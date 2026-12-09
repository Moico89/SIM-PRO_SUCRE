'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import {
  isOfflineMode,
  offlineNeedsInitialSetup,
  setupInitialOfflineSuperAdmin,
  verifyOfflineCredentials,
  getOfflineProfileById,
  getAllOfflineUsers,
  createOfflineUser,
  updateOfflineUser,
  deleteOfflineUser,
} from '@/lib/storage/offline-store';
import {
  setOfflineSessionCookie,
  clearOfflineSessionCookie,
  getOfflineSessionFromCookies,
} from '@/lib/storage/offline-auth';
import type { Profile, UserRole } from '@/types/database';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';

const SignInSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

const SignUpSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  fullName: z.string().min(3, 'Nombre completo requerido'),
  organization: z.string().min(2, 'Organización requerida'),
  tenantId: z.string().optional(),
  role: z
    .enum([
      'superadmin',
      'admin_municipal',
      'delegado_sindical',
      'consultor_ecotraffic',
      'observador_publico',
    ])
    .default('observador_publico'),
});

const CreateAdminSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  fullName: z.string().min(3, 'Nombre requerido'),
  organization: z.string().min(2, 'Organización requerida'),
  tenantId: z.string().optional(),
  role: z.enum([
    'superadmin',
    'admin_municipal',
    'delegado_sindical',
    'consultor_ecotraffic',
    'observador_publico',
  ]),
});

async function withTimeout<T>(promise: PromiseLike<T>, ms = 2500): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AUTH_TIMEOUT')), ms)),
  ]);
}

function resolveEmailRedirectTo(): string | undefined {
  const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredSite) {
    return `${configuredSite.replace(/\/+$/, '')}/auth/callback`;
  }
  try {
    const h = headers();
    const origin = h.get('origin');
    if (origin && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return `${origin.replace(/\/+$/, '')}/auth/callback`;
    }
    const forwardedHost = h.get('x-forwarded-host') || h.get('host');
    const forwardedProto = h.get('x-forwarded-proto') || 'https';
    if (forwardedHost && !forwardedHost.includes('localhost') && !forwardedHost.includes('127.0.0.1')) {
      return `${forwardedProto}://${forwardedHost}/auth/callback`;
    }
  } catch (err) {
    logError('auth:resolveEmailRedirectTo', err);
  }
  return undefined;
}

const SetupOfflineAdminSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  fullName: z.string().min(3, 'Nombre completo requerido'),
  organization: z.string().min(2).optional(),
});

export async function getAuthEnvironmentInfo(): Promise<{
  offlineMode: boolean;
  needsInitialSetup: boolean;
}> {
  const offline = isOfflineMode();
  return {
    offlineMode: offline,
    needsInitialSetup: offline ? offlineNeedsInitialSetup() : false,
  };
}

export async function setupInitialOfflineAdmin(
  input: z.infer<typeof SetupOfflineAdminSchema>
) {
  if (!isOfflineMode()) {
    return { success: false, error: 'Disponible únicamente en la aplicación local GAMS.' };
  }
  const validation = SetupOfflineAdminSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  try {
    const profile = setupInitialOfflineSuperAdmin(validation.data);
    setOfflineSessionCookie(profile);
    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('auth:setupInitialOfflineAdmin:revalidate', revalErr);
    }
    return {
      success: true,
      user: { id: profile.id, email: profile.email },
      role: profile.role,
      organization: profile.organization,
      tenant_id: profile.tenant_id || 'tenant-gams-sucre',
      fullName: profile.full_name || validation.data.fullName.trim(),
    };
  } catch (err) {
    logError('auth:setupInitialOfflineAdmin', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'No se pudo inicializar el administrador local.',
    };
  }
}

export async function loginUser(input: z.infer<typeof SignInSchema>) {
  const validation = SignInSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  const { email, password } = validation.data;
  const emailLower = email.toLowerCase().trim();

  if (isOfflineMode()) {
    try {
      const profile = verifyOfflineCredentials(emailLower, password);
      if (!profile) {
        return { success: false, error: 'Credenciales inválidas, usuario desactivado o no registrado.' };
      }
      setOfflineSessionCookie(profile);
      try {
        revalidatePath('/');
      } catch (revalErr) {
        logError('auth:loginUser:offlineRevalidate', revalErr);
      }
      return {
        success: true,
        user: { id: profile.id, email: profile.email },
        role: profile.role,
        organization: profile.organization,
        tenant_id: profile.tenant_id || 'tenant-gams-sucre',
        fullName: profile.full_name || profile.email.split('@')[0],
      };
    } catch (err) {
      logError('auth:loginUser:offline', err, { email: emailLower });
      return { success: false, error: 'Error al autenticar en almacenamiento local.' };
    }
  }

  try {
    const supabase = createClient();
    const { data, error } = await withTimeout(
      supabase.auth.signInWithPassword({
        email: emailLower,
        password,
      }),
      6000
    );

    if (error || !data?.user) {
      if (error) logError('auth:loginUser:signIn', error, { email: emailLower });
      const rawMsg = error?.message?.toLowerCase() || '';
      if (rawMsg.includes('email not confirmed')) {
        return {
          success: false,
          error:
            'Correo pendiente de confirmación en Supabase. Confirma tu email o pide al SuperAdmin habilitar tu cuenta.',
        };
      }
      return { success: false, error: 'Credenciales inválidas o usuario no registrado.' };
    }

    let role: UserRole = 'observador_publico';
    let org = 'Sociedad Civil';
    let tenant = 'tenant-gams-sucre';
    let name = data.user.email?.split('@')[0] || 'Usuario Tarify OS';

    try {
      const { data: profile, error: profileErr } = await withTimeout(
        supabase.from('profiles').select('*').eq('id', data.user.id).single(),
        2000
      );

      if (profileErr) {
        logError('auth:loginUser:profile', profileErr, { userId: data.user.id });
      } else if (profile) {
        if (profile.is_active === false) {
          await supabase.auth.signOut();
          return { success: false, error: 'Cuenta desactivada por el administrador.' };
        }
        role = (profile.role as UserRole) || 'observador_publico';
        org = profile.organization || org;
        name = profile.full_name || name;
        if (profile.tenant_id) tenant = profile.tenant_id;
      }
    } catch (profileEx) {
      logError('auth:loginUser:profileEx', profileEx, { userId: data.user.id });
    }

    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('auth:loginUser:revalidate', revalErr);
    }

    return {
      success: true,
      user: { id: data.user.id, email: data.user.email || emailLower },
      role,
      organization: org,
      tenant_id: tenant,
      fullName: name,
    };
  } catch (err) {
    logError('auth:loginUser:unexpected', err, { email: emailLower });
    return { success: false, error: 'Servicio de autenticación no disponible.' };
  }
}

export async function registerUser(input: z.infer<typeof SignUpSchema>) {
  const validation = SignUpSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  const { email, password, fullName, organization, tenantId } = validation.data;
  const emailLower = email.toLowerCase().trim();

  // Registro público SIEMPRE asigna observador_publico (Zero-Trust)
  const assignedRole: UserRole = 'observador_publico';
  const assignedOrg = organization.trim();
  const assignedTenant = tenantId || 'tenant-gams-sucre';

  if (isOfflineMode()) {
    try {
      if (offlineNeedsInitialSetup()) {
        return {
          success: false,
          error: 'Primero debe crear la cuenta SuperAdmin inicial del equipo GAMS.',
        };
      }
      const profile = createOfflineUser({
        email: emailLower,
        password,
        fullName: fullName.trim(),
        organization: assignedOrg,
        tenantId: assignedTenant,
        role: assignedRole,
      });
      try {
        revalidatePath('/');
      } catch (revalErr) {
        logError('auth:registerUser:offlineRevalidate', revalErr);
      }
      return {
        success: true,
        message: `Usuario ${fullName.trim()} (${assignedRole}) registrado localmente. Ya puede iniciar sesión.`,
        user: { id: profile.id, email: profile.email },
      };
    } catch (err) {
      logError('auth:registerUser:offline', err, { email: emailLower });
      return {
        success: false,
        error: err instanceof Error ? err.message : 'No se pudo registrar el usuario local.',
      };
    }
  }

  try {
    const supabase = createClient();
    const emailRedirectTo = resolveEmailRedirectTo();
    const { data, error } = await withTimeout(
      supabase.auth.signUp({
        email: emailLower,
        password,
        options: {
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
          data: {
            full_name: fullName.trim(),
            organization: assignedOrg,
            tenant_id: assignedTenant,
            role: assignedRole,
          },
        },
      }),
      3000
    );

    if (error || !data?.user) {
      logError('auth:registerUser:signUp', error ?? new Error('No user returned'), { email: emailLower });
      return { success: false, error: error?.message || 'No se pudo completar el registro.' };
    }

    const { error: profileErr } = await withTimeout(
      supabase.from('profiles').upsert({
        id: data.user.id,
        email: data.user.email || emailLower,
        full_name: fullName.trim(),
        role: assignedRole,
        organization: assignedOrg,
        tenant_id: assignedTenant,
        is_active: true,
      }),
      2000
    );

    if (profileErr) {
      logError('auth:registerUser:profileUpsert', profileErr, { userId: data.user.id });
    }

    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('auth:registerUser:revalidate', revalErr);
    }

    return {
      success: true,
      message: data.session
        ? `Usuario ${fullName.trim()} (${assignedRole}) registrado exitosamente. Ya puede iniciar sesión.`
        : `Registro recibido para ${fullName.trim()} (${assignedRole}). Revisa tu correo y confirma el enlace antes de iniciar sesión.`,
      user: { id: data.user.id, email: emailLower },
    };
  } catch (err: unknown) {
    logError('auth:registerUser:unexpected', err, { email: emailLower });
    const errorMsg = err instanceof Error ? err.message : 'Error al registrar usuario';
    return { success: false, error: errorMsg };
  }
}

export async function logoutUser() {
  if (isOfflineMode()) {
    try {
      clearOfflineSessionCookie();
      revalidatePath('/');
    } catch (err) {
      logError('auth:logoutUser:offline', err);
    }
    return { success: true };
  }
  try {
    const supabase = createClient();
    await withTimeout(supabase.auth.signOut(), 2000);
  } catch (err) {
    logError('auth:logoutUser', err);
  }
  try {
    revalidatePath('/');
  } catch (revalErr) {
    logError('auth:logoutUser:revalidate', revalErr);
  }
  return { success: true };
}

export async function getCurrentUserProfile(): Promise<{
  success: boolean;
  profile?: Profile;
  error?: string;
}> {
  if (isOfflineMode()) {
    try {
      const session = getOfflineSessionFromCookies();
      if (!session) {
        return { success: false, error: 'No autenticado' };
      }
      const profile = getOfflineProfileById(session.userId);
      if (!profile || profile.is_active === false) {
        return { success: false, error: 'No autenticado' };
      }
      return { success: true, profile };
    } catch (err) {
      logError('auth:getCurrentUserProfile:offline', err);
      return { success: false, error: 'Almacén local no disponible' };
    }
  }
  try {
    const supabase = createClient();
    const { data, error } = await withTimeout(supabase.auth.getUser(), 1500);

    if (error || !data?.user) {
      return { success: false, error: 'No autenticado' };
    }

    const user = data.user;
    const { data: profile, error: profileErr } = await withTimeout(
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      1500
    );

    if (profileErr) {
      logError('auth:getCurrentUserProfile:profile', profileErr, { userId: user.id });
    }

    if (profile) {
      return { success: true, profile: profile as Profile };
    }

    const fallbackProfile: Profile = {
      id: user.id,
      email: user.email || 'observador@publico.local',
      full_name: user.email?.split('@')[0] || 'Observador Público',
      role: 'observador_publico',
      organization: 'Sociedad Civil',
      tenant_id: 'tenant-gams-sucre',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return { success: true, profile: fallbackProfile };
  } catch (err) {
    logError('auth:getCurrentUserProfile', err);
    return { success: false, error: 'Servicio no disponible' };
  }
}

export async function getAllUsers(): Promise<{
  success: boolean;
  users?: Profile[];
  error?: string;
}> {
  try {
    await requireRole(['superadmin']);
    if (isOfflineMode()) {
      return { success: true, users: getAllOfflineUsers() };
    }
    const supabase = createClient();
    const { data, error } = await withTimeout(
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      2000
    );

    if (error) {
      logError('auth:getAllUsers', error);
      return { success: false, error: error.message };
    }

    return { success: true, users: (data as Profile[]) || [] };
  } catch (err) {
    logError('auth:getAllUsers', err);
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

export async function createAdminUserBySuperAdmin(input: z.infer<typeof CreateAdminSchema>) {
  const validation = CreateAdminSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  try {
    await requireRole(['superadmin']);
    const { email, password, fullName, organization, role, tenantId } = validation.data;
    const emailLower = email.toLowerCase().trim();

    if (isOfflineMode()) {
      createOfflineUser({
        email: emailLower,
        password,
        fullName: fullName.trim(),
        organization: organization.trim(),
        tenantId: tenantId || 'tenant-gams-sucre',
        role,
      });
      return {
        success: true,
        message: `Usuario ${role.toUpperCase()} '${fullName.trim()}' (${emailLower}) creado localmente y autorizado.`,
      };
    }

    const supabase = createClient();
    const emailRedirectTo = resolveEmailRedirectTo();
    const { data, error } = await withTimeout(
      supabase.auth.signUp({
        email: emailLower,
        password,
        options: {
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
          data: {
            full_name: fullName.trim(),
            organization: organization.trim(),
            tenant_id: tenantId || 'tenant-gams-sucre',
            role,
          },
        },
      }),
      3000
    );

    if (error || !data?.user) {
      logError('auth:createAdminUserBySuperAdmin:signUp', error ?? new Error('No user'), { email: emailLower });
      return { success: false, error: error?.message || 'No se pudo crear el usuario en Supabase Auth.' };
    }

    const { error: profileErr } = await withTimeout(
      supabase.from('profiles').upsert({
        id: data.user.id,
        email: emailLower,
        full_name: fullName.trim(),
        organization: organization.trim(),
        tenant_id: tenantId || 'tenant-gams-sucre',
        role,
        is_active: true,
      }),
      2000
    );

    if (profileErr) {
      logError('auth:createAdminUserBySuperAdmin:profile', profileErr, { email: emailLower });
      return { success: false, error: profileErr.message };
    }

    return {
      success: true,
      message: `Usuario ${role.toUpperCase()} '${fullName.trim()}' (${emailLower}) creado y autorizado exitosamente.`,
    };
  } catch (err) {
    logError('auth:createAdminUserBySuperAdmin', err);
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

export async function toggleUserActiveStatus(userId: string, isActive: boolean) {
  try {
    await requireRole(['superadmin']);
    if (isOfflineMode()) {
      updateOfflineUser({ userId, isActive });
      return {
        success: true,
        message: `Estado de usuario actualizado a: ${isActive ? 'Activo' : 'Inactivo'}`,
      };
    }
    const supabase = createClient();
    const { error } = await withTimeout(
      supabase
        .from('profiles')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', userId),
      2000
    );

    if (error) {
      logError('auth:toggleUserActiveStatus', error, { userId });
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: `Estado de usuario actualizado a: ${isActive ? 'Activo' : 'Inactivo'}`,
    };
  } catch (err) {
    logError('auth:toggleUserActiveStatus', err, { userId });
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

export async function updateUserRoleBySuperAdmin(userId: string, newRole: UserRole) {
  try {
    await requireRole(['superadmin']);
    if (isOfflineMode()) {
      updateOfflineUser({ userId, role: newRole });
      return {
        success: true,
        message: `Rol actualizado a ${newRole}`,
      };
    }
    const supabase = createClient();
    const { error } = await withTimeout(
      supabase
        .from('profiles')
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq('id', userId),
      2000
    );

    if (error) {
      logError('auth:updateUserRoleBySuperAdmin', error, { userId, newRole });
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: `Rol actualizado a ${newRole}`,
    };
  } catch (err) {
    logError('auth:updateUserRoleBySuperAdmin', err, { userId, newRole });
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

export async function updateUserBySuperAdmin(input: {
  userId: string;
  email: string;
  fullName: string;
  organization: string;
  role: UserRole;
  tenantId: string;
  password?: string;
}) {
  try {
    await requireRole(['superadmin']);
    if (isOfflineMode()) {
      updateOfflineUser({
        userId: input.userId,
        email: input.email,
        fullName: input.fullName,
        organization: input.organization,
        role: input.role,
        tenantId: input.tenantId,
        password: input.password && input.password.length >= 6 ? input.password : undefined,
      });
      return {
        success: true,
        message: `Usuario '${input.fullName}' (${input.role}) actualizado localmente.`,
      };
    }
    const supabase = createClient();
    const { error } = await withTimeout(
      supabase
        .from('profiles')
        .update({
          email: input.email.toLowerCase().trim(),
          full_name: input.fullName.trim(),
          organization: input.organization.trim(),
          role: input.role,
          tenant_id: input.tenantId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', input.userId),
      2000
    );

    if (error) {
      logError('auth:updateUserBySuperAdmin', error, { userId: input.userId });
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: `Usuario '${input.fullName}' (${input.role}) actualizado exitosamente.`,
    };
  } catch (err) {
    logError('auth:updateUserBySuperAdmin', err, { userId: input.userId });
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

export async function deleteUserBySuperAdmin(userId: string) {
  try {
    await requireRole(['superadmin']);
    if (isOfflineMode()) {
      deleteOfflineUser(userId);
      return {
        success: true,
        message: 'Usuario eliminado del directorio local.',
      };
    }
    const supabase = createClient();
    const { error } = await withTimeout(
      supabase.from('profiles').delete().eq('id', userId),
      2000
    );

    if (error) {
      logError('auth:deleteUserBySuperAdmin', error, { userId });
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: 'Usuario eliminado del directorio.',
    };
  } catch (err) {
    logError('auth:deleteUserBySuperAdmin', err, { userId });
    return { success: false, error: err instanceof Error ? err.message : 'No autorizado' };
  }
}

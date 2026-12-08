import { createClient } from '@/lib/supabase/server';
import { logError } from '@/lib/logger';
import { isOfflineMode, getOfflineProfileById } from '@/lib/storage/offline-store';
import { getOfflineSessionFromCookies } from '@/lib/storage/offline-auth';
import type { UserRole } from '@/types/database';

export interface AuthContext {
  userId: string;
  email: string;
  role: UserRole;
  organization: string;
  tenantId: string;
}

async function withAuthTimeout<T>(promise: PromiseLike<T>, ms = 2000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AUTH_TIMEOUT')), ms)),
  ]);
}

/**
 * Verifies an active Supabase Auth session on the server.
 * Throws UNAUTHORIZED if no authenticated user exists.
 */
export async function requireSession(): Promise<AuthContext> {
  if (isOfflineMode()) {
    const session = getOfflineSessionFromCookies();
    if (!session) {
      throw new Error('UNAUTHORIZED: Sesión no autenticada.');
    }
    const profile = getOfflineProfileById(session.userId);
    if (!profile) {
      throw new Error('UNAUTHORIZED: Sesión no autenticada.');
    }
    if (profile.is_active === false) {
      throw new Error('FORBIDDEN: Cuenta desactivada.');
    }
    return {
      userId: profile.id,
      email: profile.email,
      role: profile.role,
      organization: profile.organization,
      tenantId: profile.tenant_id || 'tenant-gams-sucre',
    };
  }

  const supabase = createClient();

  let user: { id: string; email?: string } | null = null;
  try {
    const { data, error } = await withAuthTimeout(supabase.auth.getUser(), 2000);
    if (error || !data?.user) {
      throw new Error('UNAUTHORIZED: Sesión no autenticada.');
    }
    user = data.user;
  } catch (err) {
    logError('auth:requireSession', err);
    throw new Error('UNAUTHORIZED: Sesión no autenticada.');
  }

  let role: UserRole = 'observador_publico';
  let organization = 'Sociedad Civil';
  let tenantId = 'tenant-gams-sucre';

  try {
    const { data: profile, error: profileErr } = await withAuthTimeout(
      supabase
        .from('profiles')
        .select('role, organization, tenant_id, is_active')
        .eq('id', user.id)
        .single(),
      2000
    );

    if (profileErr) {
      logError('auth:requireSession:profile', profileErr, { userId: user.id });
    } else if (profile) {
      if (profile.is_active === false) {
        throw new Error('FORBIDDEN: Cuenta desactivada.');
      }
      role = (profile.role as UserRole) || 'observador_publico';
      organization = profile.organization || organization;
      tenantId = profile.tenant_id || tenantId;
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('FORBIDDEN')) {
      throw err;
    }
    logError('auth:requireSession:profileFetch', err, { userId: user.id });
  }

  return {
    userId: user.id,
    email: user.email || 'usuario@local',
    role,
    organization,
    tenantId,
  };
}

/**
 * Verifies an active session and checks that the server-resolved role is allowed.
 * Throws UNAUTHORIZED or FORBIDDEN otherwise.
 */
export async function requireRole(allowed: UserRole[]): Promise<AuthContext> {
  const ctx = await requireSession();
  if (!allowed.includes(ctx.role)) {
    logError('auth:requireRole', new Error('Role not permitted'), {
      userId: ctx.userId,
      role: ctx.role,
      allowed,
    });
    throw new Error(`FORBIDDEN: El rol '${ctx.role}' no tiene permisos para esta operación.`);
  }
  return ctx;
}

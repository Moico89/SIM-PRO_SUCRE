'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError, logInfo } from '@/lib/logger';
import {
  isOfflineMode,
  getOfflineParameters,
  updateOfflineParameter,
  appendOfflineAuditLog,
} from '@/lib/storage/offline-store';
import { UpdateParameterSchema, type UpdateParameterInput } from '@/lib/validations/parameters';
import type { SystemParameters } from '@/types/database';
import { revalidatePath } from 'next/cache';

export async function updateSystemParameter(input: UpdateParameterInput) {
  const validation = UpdateParameterSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  const { sessionId, parameterId, field, newValue, justification } = validation.data;

  let auth;
  try {
    auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  } catch (err) {
    logError('parameters:updateSystemParameter:auth', err, { sessionId, field });
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Acceso denegado.',
    };
  }

  try {
    if (isOfflineMode()) {
      const prev = getOfflineParameters();
      const updated = updateOfflineParameter(field as keyof SystemParameters, newValue);
      const auditEntry = appendOfflineAuditLog({
        session_id: sessionId,
        user_id: auth.userId,
        user_email: auth.email,
        user_role: auth.role,
        user_organization: auth.organization,
        action: 'CAMBIO_PARAMETRO',
        entity_name: 'system_parameters',
        entity_id: parameterId,
        field_name: field,
        old_value: { [field]: prev[field as keyof SystemParameters] },
        new_value: { [field]: newValue },
        justification,
      });

      try {
        revalidatePath('/');
      } catch (revalErr) {
        logError('parameters:updateSystemParameter:offlineRevalidate', revalErr);
      }

      logInfo('parameters:updateSystemParameter:offline', 'updated', {
        tenantId: auth.tenantId,
        userId: auth.userId,
        field,
        newValue,
      });

      return {
        success: true,
        message: `Parámetro '${field}' actualizado localmente a ${newValue} y sellado con hash SHA-256.`,
        version: updated.version || Date.now(),
        auditEntry,
      };
    }

    const supabase = createClient();

    const { error: updateErr } = await supabase
      .from('system_parameters')
      .update({
        [field]: newValue,
        updated_at: new Date().toISOString(),
      })
      .eq('id', parameterId);

    if (updateErr) {
      logError('parameters:updateSystemParameter:dbUpdate', updateErr, {
        tenantId: auth.tenantId,
        sessionId,
        parameterId,
        field,
      });
      return {
        success: false,
        error: `Error al persistir el parámetro '${field}': ${updateErr.message}`,
      };
    }

    const { error: auditErr } = await supabase.from('audit_logs').insert({
      session_id: sessionId,
      user_id: auth.userId,
      user_email: auth.email,
      user_role: auth.role,
      user_organization: auth.organization,
      action: 'CAMBIO_PARAMETRO',
      entity_name: 'system_parameters',
      entity_id: parameterId,
      field_name: field,
      new_value: { [field]: newValue },
      justification,
    });

    if (auditErr) {
      logError('parameters:updateSystemParameter:auditInsert', auditErr, {
        tenantId: auth.tenantId,
        sessionId,
        parameterId,
        field,
      });
      return {
        success: false,
        error: `El registro en bitácora de auditoría falló (${auditErr.message}). Operación abortada por trazabilidad.`,
      };
    }

    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('parameters:updateSystemParameter:revalidate', revalErr);
    }

    logInfo('parameters:updateSystemParameter', 'updated', {
      tenantId: auth.tenantId,
      userId: auth.userId,
      field,
      newValue,
    });

    return {
      success: true,
      message: `Parámetro '${field}' actualizado a ${newValue} y registrado en bitácora de auditoría.`,
      version: Date.now(),
      auditEntry: {
        id: `log-${Date.now()}`,
        session_id: sessionId,
        user_email: auth.email,
        user_role: auth.role,
        user_organization: auth.organization,
        action: 'CAMBIO_PARAMETRO' as const,
        entity_name: 'system_parameters',
        field_name: field,
        new_value: { [field]: newValue },
        justification,
        created_at: new Date().toISOString(),
      },
    };
  } catch (err: unknown) {
    logError('parameters:updateSystemParameter:unexpected', err, {
      tenantId: auth.tenantId,
      sessionId,
      field,
    });
    const errorMsg = err instanceof Error ? err.message : 'Error interno al actualizar parámetro.';
    return { success: false, error: errorMsg };
  }
}

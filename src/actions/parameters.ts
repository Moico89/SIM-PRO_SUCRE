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
import {
  DEFAULT_DATA_SOURCES,
  computeOtherFixedMonthly,
  isFixedCostSubconceptKey,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';
import { UpdateParameterSchema, type UpdateParameterInput } from '@/lib/validations/parameters';
import type { DataSourceMetadata, SystemParameters } from '@/types/database';
import { revalidatePath } from 'next/cache';

export async function updateSystemParameter(input: UpdateParameterInput) {
  const validation = UpdateParameterSchema.safeParse(input);
  if (!validation.success) {
    return { success: false, error: validation.error.errors[0].message };
  }

  const { sessionId, parameterId, field, newValue, justification, sourceName, sourceDate, sourceResponsible } =
    validation.data;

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
    const nowIso = new Date().toISOString();
    const sourceMeta: Partial<DataSourceMetadata> = {
      source_name: sourceName?.trim() || DEFAULT_DATA_SOURCES[field]?.source_name || 'No registrado',
      source_date: sourceDate?.trim() || nowIso.slice(0, 10),
      source_responsible: sourceResponsible?.trim() || auth.organization || 'No registrado',
      updated_by: auth.email,
      updated_at: nowIso,
    };

    if (isOfflineMode()) {
      const prev = getOfflineParameters();
      const updated = updateOfflineParameter(field as keyof SystemParameters, newValue, sourceMeta);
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
        old_value: { [field]: Number(prev[field as keyof SystemParameters] ?? 0) },
        new_value: {
          [field]: newValue,
          other_fixed_monthly_bs: updated.other_fixed_monthly_bs,
          source_name: sourceMeta.source_name ?? 'No registrado',
          source_responsible: sourceMeta.source_responsible ?? 'No registrado',
        },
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
        otherFixedMonthlyBs: updated.other_fixed_monthly_bs,
        dataSource: updated.data_sources?.[field],
        auditEntry,
      };
    }

    const supabase = createClient();

    const { data: currentRow } = await supabase
      .from('system_parameters')
      .select('*')
      .eq('id', parameterId)
      .single();

    const normalizedCurrent = currentRow
      ? normalizeSystemParameters(currentRow as SystemParameters)
      : null;

    const updatePayload: Record<string, unknown> = {
      [field]: newValue,
      updated_at: nowIso,
      updated_by: auth.userId,
    };

    let computedOtherFixed: number | undefined;
    if (
      normalizedCurrent &&
      (isFixedCostSubconceptKey(field) || field === 'operating_days_month')
    ) {
      computedOtherFixed = computeOtherFixedMonthly({
        ...normalizedCurrent,
        [field]: newValue,
      });
      updatePayload.other_fixed_monthly_bs = computedOtherFixed;
    }

    if (normalizedCurrent) {
      updatePayload.data_sources = {
        ...(normalizedCurrent.data_sources ?? {}),
        [field]: sourceMeta,
      };
    }

    const { error: updateErr } = await supabase
      .from('system_parameters')
      .update(updatePayload)
      .eq('id', parameterId);

    if (updateErr) {
      // Compatibilidad si la migración SICOES aún no fue ejecutada en Supabase
      const isMissingCol =
        updateErr.message.includes('column') && updateErr.message.includes('does not exist');
      if (isMissingCol && computedOtherFixed !== undefined) {
        const { error: fallbackErr } = await supabase
          .from('system_parameters')
          .update({
            other_fixed_monthly_bs: computedOtherFixed,
            updated_at: nowIso,
          })
          .eq('id', parameterId);
        if (fallbackErr) {
          logError('parameters:updateSystemParameter:dbFallback', fallbackErr, {
            tenantId: auth.tenantId,
            sessionId,
            parameterId,
            field,
          });
          return {
            success: false,
            error: `Error al persistir el parámetro '${field}': ${fallbackErr.message}`,
          };
        }
      } else {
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
      new_value: {
        [field]: newValue,
        ...(computedOtherFixed !== undefined ? { other_fixed_monthly_bs: computedOtherFixed } : {}),
        source_name: sourceMeta.source_name ?? 'No registrado',
        source_responsible: sourceMeta.source_responsible ?? 'No registrado',
      },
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
      otherFixedMonthlyBs: computedOtherFixed,
      dataSource: sourceMeta as DataSourceMetadata,
      auditEntry: {
        id: `log-${Date.now()}`,
        session_id: sessionId,
        user_email: auth.email,
        user_role: auth.role,
        user_organization: auth.organization,
        action: 'CAMBIO_PARAMETRO' as const,
        entity_name: 'system_parameters',
        field_name: field,
        new_value: {
          [field]: newValue,
          ...(computedOtherFixed !== undefined ? { other_fixed_monthly_bs: computedOtherFixed } : {}),
          source_name: sourceMeta.source_name ?? 'No registrado',
          source_responsible: sourceMeta.source_responsible ?? 'No registrado',
        },
        justification,
        created_at: nowIso,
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

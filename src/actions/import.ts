'use server';

import { requireRole } from '@/lib/auth/guard';
import { logError, logInfo } from '@/lib/logger';
import { updateSystemParameter } from '@/actions/parameters';
import {
  UpdateParameterSchema,
  type EditableParameterField,
} from '@/lib/validations/parameters';
import type { AuditLog } from '@/types/database';
import { z } from 'zod';

const ImportRowSchema = z.object({
  row: z.number().int().positive(),
  field: z.string().min(1),
  newValue: z.number().finite(),
  sourceName: z.string().optional(),
  sourceDate: z.string().optional(),
  sourceResponsible: z.string().optional(),
});

const ImportBatchSchema = z.object({
  sessionId: z.string().min(1, 'Identificador de sesión requerido'),
  parameterId: z.string().min(1, 'Identificador de parámetro requerido'),
  justification: z
    .string()
    .min(
      10,
      'La justificación técnica debe contener al menos 10 caracteres para cumplir con la auditoría municipal'
    ),
  rows: z.array(ImportRowSchema).min(1, 'Debe enviar al menos un parámetro para importar'),
});

export interface ImportBatchResult {
  success: boolean;
  error?: string;
  appliedCount?: number;
  appliedValues?: Partial<Record<EditableParameterField, number>>;
  otherFixedMonthlyBs?: number;
  auditEntries?: AuditLog[];
  rowErrors?: Array<{ row: number; field: string; message: string }>;
}

/**
 * Importación masiva atómica y auditada de parámetros desde hoja de cálculo.
 * - Valida RBAC en servidor (`requireRole`).
 * - Valida TODAS las filas con `UpdateParameterSchema` antes de persistir nada.
 * - Reutiliza `updateSystemParameter` para garantizar trazabilidad e inmutabilidad
 *   (Supabase o almacén offline SHA-256).
 */
export async function importParametersBatch(
  input: z.infer<typeof ImportBatchSchema>
): Promise<ImportBatchResult> {
  let auth;
  try {
    auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  } catch (err) {
    logError('import:importParametersBatch:auth', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Acceso denegado.',
    };
  }

  const parsedBatch = ImportBatchSchema.safeParse(input);
  if (!parsedBatch.success) {
    return {
      success: false,
      error: parsedBatch.error.errors[0].message,
    };
  }

  const { sessionId, parameterId, justification, rows } = parsedBatch.data;
  const rowErrors: Array<{ row: number; field: string; message: string }> = [];
  const validatedInputs: Array<{
    row: number;
    field: EditableParameterField;
    newValue: number;
    sourceName?: string;
    sourceDate?: string;
    sourceResponsible?: string;
  }> = [];

  const seenFields = new Set<string>();
  for (const row of rows) {
    if (seenFields.has(row.field)) {
      rowErrors.push({
        row: row.row,
        field: row.field,
        message: `Fila ${row.row}: Parámetro duplicado '${row.field}'.`,
      });
      continue;
    }
    seenFields.add(row.field);

    const check = UpdateParameterSchema.safeParse({
      sessionId,
      parameterId,
      field: row.field,
      newValue: row.newValue,
      justification,
      sourceName: row.sourceName,
      sourceDate: row.sourceDate,
      sourceResponsible: row.sourceResponsible,
    });

    if (!check.success) {
      rowErrors.push({
        row: row.row,
        field: row.field,
        message: `Fila ${row.row}: ${check.error.errors[0].message}`,
      });
      continue;
    }

    validatedInputs.push({
      row: row.row,
      field: check.data.field,
      newValue: check.data.newValue,
      sourceName: check.data.sourceName,
      sourceDate: check.data.sourceDate,
      sourceResponsible: check.data.sourceResponsible,
    });
  }

  // Atomicidad: si existe un solo error, no se persiste ninguna fila
  if (rowErrors.length > 0) {
    logError('import:importParametersBatch:validationFailed', new Error('Batch validation failed'), {
      tenantId: auth.tenantId,
      userId: auth.userId,
      errorCount: rowErrors.length,
    });
    return {
      success: false,
      error: `Importación cancelada por atomicidad: ${rowErrors.length} error(es) de validación detectado(s).`,
      rowErrors,
    };
  }

  const appliedValues: Partial<Record<EditableParameterField, number>> = {};
  const auditEntries: AuditLog[] = [];
  let latestOtherFixed: number | undefined;

  for (const item of validatedInputs) {
    const res = await updateSystemParameter({
      sessionId,
      parameterId,
      field: item.field,
      newValue: item.newValue,
      justification: `[Importación Excel Fila ${item.row}] ${justification}`,
      sourceName: item.sourceName,
      sourceDate: item.sourceDate,
      sourceResponsible: item.sourceResponsible,
    });

    if (!res.success) {
      logError('import:importParametersBatch:applyFailed', new Error(res.error || 'Write failed'), {
        tenantId: auth.tenantId,
        userId: auth.userId,
        row: item.row,
        field: item.field,
      });
      return {
        success: false,
        error: `Fallo al persistir fila ${item.row} ('${item.field}'): ${res.error || 'Error desconocido'}`,
        appliedCount: Object.keys(appliedValues).length,
        appliedValues,
        auditEntries,
      };
    }

    appliedValues[item.field] = item.newValue;
    if (res.otherFixedMonthlyBs !== undefined) {
      latestOtherFixed = res.otherFixedMonthlyBs;
    }
    if (res.auditEntry) {
      auditEntries.push(res.auditEntry as AuditLog);
    }
  }

  logInfo('import:importParametersBatch', 'completed', {
    tenantId: auth.tenantId,
    userId: auth.userId,
    appliedCount: validatedInputs.length,
  });

  return {
    success: true,
    appliedCount: validatedInputs.length,
    appliedValues,
    otherFixedMonthlyBs: latestOtherFixed,
    auditEntries,
  };
}

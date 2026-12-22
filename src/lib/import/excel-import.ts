import * as XLSX from 'xlsx';
import {
  PARAMETER_FIELD_VALUES,
  PARAMETER_RANGES,
  UpdateParameterSchema,
  type EditableParameterField,
} from '@/lib/validations/parameters';
import {
  DEFAULT_DATA_SOURCES,
  getDataSourceDisplay,
} from '@/lib/parameters/fixed-costs';
import type { SystemParameters } from '@/types/database';

export interface ImportRowError {
  row: number;
  field: string;
  value: string;
  message: string;
}

export interface ValidatedImportRow {
  row: number;
  field: EditableParameterField;
  newValue: number;
  unit: string;
  sourceName: string;
  sourceDate: string;
  sourceResponsible: string;
}

export interface ImportValidationResult {
  valid: boolean;
  sheetName: string;
  rows: ValidatedImportRow[];
  errors: ImportRowError[];
  summary: string;
}

function normalizeHeader(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
}

function isEditableParameterField(candidate: string): candidate is EditableParameterField {
  return (PARAMETER_FIELD_VALUES as readonly string[]).includes(candidate);
}

function findColumnIndex(headers: string[], aliases: readonly string[]): number {
  for (const alias of aliases) {
    const idx = headers.indexOf(alias);
    if (idx >= 0) return idx;
  }
  return -1;
}

function parseStrictNumeric(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/\s+/g, '');
    if (cleaned.length === 0) return null;
    // Soporta decimal con coma o punto único (no ambigüedad tipo texto)
    const normalized =
      cleaned.includes(',') && !cleaned.includes('.')
        ? cleaned.replace(',', '.')
        : cleaned;
    if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
      return null;
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Parsea y valida atómicamente un archivo estructurado (.xlsx / .csv)
 * con hoja `PARAMETROS` (columnas mínimas: `parametro`/`key`, `valor`/`value`,
 * opcionales: `unidad`, `fuente`, `fecha`, `responsable`).
 */
export function parseAndValidateImportWorkbook(
  data: ArrayBuffer | Uint8Array,
  context: { sessionId: string; parameterId: string; justification: string }
): ImportValidationResult {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(data, { type: 'array' });
  } catch (err) {
    return {
      valid: false,
      sheetName: '',
      rows: [],
      errors: [
        {
          row: 0,
          field: 'archivo',
          value: '',
          message:
            err instanceof Error
              ? `No se pudo leer el archivo estructurado: ${err.message}`
              : 'Formato de archivo inválido. Utilice .xlsx o .csv.',
        },
      ],
      summary: 'Error de lectura de archivo.',
    };
  }

  const targetSheetName =
    workbook.SheetNames.find((n) => normalizeHeader(n) === 'parametros') ??
    workbook.SheetNames[0];

  if (!targetSheetName) {
    return {
      valid: false,
      sheetName: '',
      rows: [],
      errors: [
        {
          row: 0,
          field: 'hoja',
          value: '',
          message: 'El archivo no contiene ninguna hoja legible.',
        },
      ],
      summary: 'Archivo sin hojas.',
    };
  }

  const sheet = workbook.Sheets[targetSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 2) {
    return {
      valid: false,
      sheetName: targetSheetName,
      rows: [],
      errors: [
        {
          row: 1,
          field: 'encabezado',
          value: '',
          message:
            'La hoja PARAMETROS debe incluir una fila de encabezados y al menos una fila de datos.',
        },
      ],
      summary: 'No se encontraron registros para importar.',
    };
  }

  const headers = (matrix[0] as unknown[]).map(normalizeHeader);
  const keyIdx = findColumnIndex(headers, ['parametro', 'key', 'clave', 'campo', 'field']);
  const valIdx = findColumnIndex(headers, ['valor', 'value', 'nuevo_valor', 'importe']);
  const unitIdx = findColumnIndex(headers, ['unidad', 'unit']);
  const sourceIdx = findColumnIndex(headers, ['fuente', 'source', 'source_name']);
  const dateIdx = findColumnIndex(headers, ['fecha', 'date', 'source_date']);
  const respIdx = findColumnIndex(headers, [
    'responsable',
    'responsible',
    'source_responsible',
  ]);

  if (keyIdx < 0 || valIdx < 0) {
    return {
      valid: false,
      sheetName: targetSheetName,
      rows: [],
      errors: [
        {
          row: 1,
          field: 'encabezado',
          value: headers.join(', '),
          message:
            'Columnas obligatorias faltantes. Se requieren columnas "parametro" (o "key") y "valor" (o "value").',
        },
      ],
      summary: 'Encabezados inválidos.',
    };
  }

  const errors: ImportRowError[] = [];
  const rows: ValidatedImportRow[] = [];
  const seenKeys = new Set<string>();
  const safeJustification =
    context.justification.trim().length >= 10
      ? context.justification.trim()
      : 'Validación preliminar de estructura de archivo importado';

  for (let i = 1; i < matrix.length; i++) {
    const rawRow = matrix[i] as unknown[];
    const excelRowNum = i + 1;
    const rawKey = String(rawRow[keyIdx] ?? '').trim();
    const rawVal = rawRow[valIdx];

    if (rawKey === '' && String(rawVal ?? '').trim() === '') {
      continue;
    }

    if (rawKey === '') {
      errors.push({
        row: excelRowNum,
        field: 'parametro',
        value: '',
        message: `Fila ${excelRowNum}: El nombre del parámetro es obligatorio.`,
      });
      continue;
    }

    if (!isEditableParameterField(rawKey)) {
      errors.push({
        row: excelRowNum,
        field: rawKey,
        value: String(rawVal ?? ''),
        message: `Fila ${excelRowNum}: Parámetro desconocido o no editable '${rawKey}'.`,
      });
      continue;
    }

    if (seenKeys.has(rawKey)) {
      errors.push({
        row: excelRowNum,
        field: rawKey,
        value: String(rawVal ?? ''),
        message: `Fila ${excelRowNum}: Parámetro duplicado '${rawKey}'.`,
      });
      continue;
    }
    seenKeys.add(rawKey);

    const parsedNum = parseStrictNumeric(rawVal);
    if (parsedNum === null) {
      errors.push({
        row: excelRowNum,
        field: rawKey,
        value: String(rawVal ?? ''),
        message: `Fila ${excelRowNum}: El valor '${String(rawVal ?? '')}' para '${rawKey}' no es un número válido.`,
      });
      continue;
    }

    const spec = PARAMETER_RANGES[rawKey];
    const sourceName =
      sourceIdx >= 0 && String(rawRow[sourceIdx] ?? '').trim()
        ? String(rawRow[sourceIdx]).trim()
        : DEFAULT_DATA_SOURCES[rawKey]?.source_name || 'No registrado';
    const sourceDate =
      dateIdx >= 0 && String(rawRow[dateIdx] ?? '').trim()
        ? String(rawRow[dateIdx]).trim()
        : new Date().toISOString().slice(0, 10);
    const sourceResponsible =
      respIdx >= 0 && String(rawRow[respIdx] ?? '').trim()
        ? String(rawRow[respIdx]).trim()
        : 'No registrado';

    const check = UpdateParameterSchema.safeParse({
      sessionId: context.sessionId,
      parameterId: context.parameterId,
      field: rawKey,
      newValue: parsedNum,
      justification: safeJustification,
      sourceName,
      sourceDate,
      sourceResponsible,
    });

    if (!check.success) {
      errors.push({
        row: excelRowNum,
        field: rawKey,
        value: String(parsedNum),
        message: `Fila ${excelRowNum}: ${check.error.errors[0].message}`,
      });
      continue;
    }

    rows.push({
      row: excelRowNum,
      field: rawKey,
      newValue: parsedNum,
      unit: unitIdx >= 0 && String(rawRow[unitIdx] ?? '').trim()
        ? String(rawRow[unitIdx]).trim()
        : spec.unit,
      sourceName,
      sourceDate,
      sourceResponsible,
    });
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push({
      row: 0,
      field: 'datos',
      value: '',
      message: 'No se encontraron filas válidas de parámetros en la hoja.',
    });
  }

  const valid = errors.length === 0 && rows.length > 0;
  return {
    valid,
    sheetName: targetSheetName,
    rows,
    errors,
    summary: valid
      ? `${rows.length} parámetro(s) validados listos para importar de forma atómica.`
      : `Validación rechazada: ${errors.length} error(es) detectado(s). No se aplicó ningún cambio.`,
  };
}

/**
 * Genera y descarga una plantilla oficial .xlsx compatible con la importación
 * estructurada exigida por el Módulo 2 de SICOES CM-291/26.
 */
export function downloadImportTemplateWorkbook(params: SystemParameters): void {
  const wb = XLSX.utils.book_new();

  const header = ['parametro', 'valor', 'unidad', 'fuente', 'fecha', 'responsable'];
  const paramRows = PARAMETER_FIELD_VALUES.map((key) => {
    const spec = PARAMETER_RANGES[key];
    const currentValue = Number((params[key] as number | undefined) ?? 0);
    const src = getDataSourceDisplay(params, key);
    return [
      key,
      Number(currentValue.toFixed(4)),
      spec.unit,
      src.source_name,
      src.source_date,
      src.source_responsible,
    ];
  });

  const wsParams = XLSX.utils.aoa_to_sheet([header, ...paramRows]);
  XLSX.utils.book_append_sheet(wb, wsParams, 'PARAMETROS');

  const instructions = [
    ['PLANTILLA DE IMPORTACIÓN MASIVA — TARIFY OS / GAM SUCRE (SICOES CM-291/26)'],
    [''],
    ['REGLAS DE VALIDACIÓN ATÓMICA:'],
    ['1. No cambie los nombres de la primera fila (parametro, valor, unidad, fuente, fecha, responsable).'],
    ['2. La columna "parametro" debe corresponder exactamente a una clave válida del sistema.'],
    ['3. La columna "valor" debe ser numérica y encontrarse dentro del rango permitido.'],
    ['4. Si UNA SOLA fila presenta error de formato o rango, NO se aplica ningún cambio.'],
    ['5. Toda importación requiere justificación técnica (>= 10 caracteres) y se audita en bitácora.'],
    [''],
    ['CLAVE PARAMETRO', 'DESCRIPCIÓN', 'MÍNIMO', 'MÁXIMO', 'UNIDAD'],
    ...PARAMETER_FIELD_VALUES.map((key) => {
      const spec = PARAMETER_RANGES[key];
      return [key, spec.label, spec.min, spec.max, spec.unit];
    }),
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(instructions);
  XLSX.utils.book_append_sheet(wb, wsGuide, 'INSTRUCCIONES');

  XLSX.writeFile(wb, 'Plantilla_Importacion_Parametros_GAMS_Sucre.xlsx');
}

'use client';

import React, { useState } from 'react';
import {
  downloadImportTemplateWorkbook,
  parseAndValidateImportWorkbook,
  type ImportValidationResult,
} from '@/lib/import/excel-import';
import { importParametersBatch } from '@/actions/import';
import type { AuditLog, SystemParameters } from '@/types/database';
import type { EditableParameterField } from '@/lib/validations/parameters';

interface ImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  params: SystemParameters;
  onImportApplied: (payload: {
    appliedValues: Partial<Record<EditableParameterField, number>>;
    otherFixedMonthlyBs?: number;
    auditEntries: AuditLog[];
  }) => void;
}

export default function ImportExcelModal({
  isOpen,
  onClose,
  params,
  onImportApplied,
}: ImportExcelModalProps) {
  const [fileName, setFileName] = useState<string>('');
  const [justification, setJustification] = useState<string>('');
  const [validation, setValidation] = useState<ImportValidationResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseAndValidateImportWorkbook(buffer, {
        sessionId: params.session_id,
        parameterId: params.id,
        justification: justification || 'Importación masiva estructurada desde hoja de cálculo',
      });
      setValidation(result);
    } catch (err) {
      setValidation(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo procesar el archivo seleccionado.'
      );
    }
  };

  const handleConfirmImport = async () => {
    if (!validation || !validation.valid) {
      setErrorMsg('Corrija los errores del archivo antes de confirmar la importación.');
      return;
    }
    if (justification.trim().length < 10) {
      setErrorMsg('Ingrese una justificación técnica de al menos 10 caracteres.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await importParametersBatch({
        sessionId: params.session_id,
        parameterId: params.id,
        justification: justification.trim(),
        rows: validation.rows.map((r) => ({
          row: r.row,
          field: r.field,
          newValue: r.newValue,
          sourceName: r.sourceName,
          sourceDate: r.sourceDate,
          sourceResponsible: r.sourceResponsible,
        })),
      });

      setIsSubmitting(false);

      if (!res.success) {
        setErrorMsg(res.error || 'La importación fue rechazada por el servidor.');
        return;
      }

      onImportApplied({
        appliedValues: res.appliedValues ?? {},
        otherFixedMonthlyBs: res.otherFixedMonthlyBs,
        auditEntries: res.auditEntries ?? [],
      });

      setSuccessMsg(
        `Se importaron ${res.appliedCount ?? 0} parámetro(s) y se registraron en la bitácora de auditoría.`
      );
      setValidation(null);
      setFileName('');
      setJustification('');
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(
        err instanceof Error ? err.message : 'Error inesperado durante la importación.'
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="bg-[#1F2328] text-white px-6 py-4 flex justify-between items-center border-b-2 border-[#E04438]">
          <div>
            <h3 className="text-sm font-black tracking-tight">
              Importación Masiva Estructurada (.xlsx / .csv)
            </h3>
            <p className="text-[11px] text-slate-300">
              Carga validada atómicamente con trazabilidad en bitácora (SICOES CM-291/26 · Módulo 2)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white text-2xl font-bold leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Descarga de Plantilla */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              <strong className="text-slate-900 block">1. Descargar Plantilla Oficial</strong>
              Incluye la hoja <code className="font-mono font-bold">PARAMETROS</code> con los valores actuales, rangos y columnas de procedencia.
            </div>
            <button
              type="button"
              onClick={() => downloadImportTemplateWorkbook(params)}
              className="px-4 py-2 rounded-xl bg-[#1F2328] hover:bg-slate-800 text-[#E5A918] text-xs font-bold shrink-0 transition-colors cursor-pointer"
            >
              Descargar Plantilla .xlsx
            </button>
          </div>

          {/* Selección de Archivo */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              2. Seleccionar Archivo Estructurado (.xlsx / .csv)
            </label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-700 border border-slate-300 rounded-xl p-2 bg-white file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-red-50 file:text-[#D32F2F] hover:file:bg-red-100 cursor-pointer"
            />
            {fileName && (
              <p className="text-[11px] text-slate-500 mt-1">Archivo cargado: {fileName}</p>
            )}
          </div>

          {/* Justificación Obligatoria */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              3. Justificación Técnica Obligatoria
            </label>
            <textarea
              rows={2}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Ej: Actualización según acta de mesa técnica N° 12 y planilla oficial verificada..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#D32F2F] outline-none"
            />
            <span className="text-[10px] text-slate-400">
              Mínimo 10 caracteres. Se registrará junto con el usuario y cada parámetro importado.
            </span>
          </div>

          {/* Mensajes */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              {successMsg}
            </div>
          )}

          {/* Resultado de Validación */}
          {validation && (
            <div className="space-y-3">
              <div
                className={`p-3 rounded-xl text-xs font-bold border ${
                  validation.valid
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border-rose-200'
                }`}
              >
                Hoja &ldquo;{validation.sheetName}&rdquo;: {validation.summary}
              </div>

              {validation.errors.length > 0 && (
                <div className="border border-rose-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-rose-100 text-rose-900">
                      <tr>
                        <th className="py-1.5 px-2">Fila</th>
                        <th className="py-1.5 px-2">Campo</th>
                        <th className="py-1.5 px-2">Valor</th>
                        <th className="py-1.5 px-2">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100">
                      {validation.errors.map((err, idx) => (
                        <tr key={`${err.row}-${err.field}-${idx}`}>
                          <td className="py-1.5 px-2 font-mono">{err.row}</td>
                          <td className="py-1.5 px-2 font-mono">{err.field}</td>
                          <td className="py-1.5 px-2 font-mono">{err.value}</td>
                          <td className="py-1.5 px-2 text-rose-800">{err.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {validation.valid && validation.rows.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0">
                      <tr>
                        <th className="py-1.5 px-2">Fila</th>
                        <th className="py-1.5 px-2">Parámetro</th>
                        <th className="py-1.5 px-2 text-right">Valor</th>
                        <th className="py-1.5 px-2">Fuente</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {validation.rows.map((r) => (
                        <tr key={r.field}>
                          <td className="py-1.5 px-2 font-mono">{r.row}</td>
                          <td className="py-1.5 px-2 font-mono font-semibold">{r.field}</td>
                          <td className="py-1.5 px-2 text-right font-mono font-bold">
                            {r.newValue} {r.unit}
                          </td>
                          <td className="py-1.5 px-2 text-slate-600">{r.sourceName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={isSubmitting || !validation?.valid}
            onClick={handleConfirmImport}
            className="px-4 py-2 text-xs font-bold bg-[#D32F2F] hover:bg-[#B71C1C] text-white rounded-xl disabled:opacity-50 transition-all shadow-sm cursor-pointer"
          >
            {isSubmitting ? 'Importando...' : 'Confirmar Importación Auditada'}
          </button>
        </div>
      </div>
    </div>
  );
}

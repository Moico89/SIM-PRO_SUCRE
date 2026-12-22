/**
 * Formateador numérico institucional unificado para Tarify OS (GAM Sucre).
 * Convención: separador de miles con punto (.) y decimal con coma (,).
 * Ej: 7899.32 -> "7.899,32"
 */
export function formatNum(value: number, decimals: number = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatBs(value: number, decimals: number = 2): string {
  return `Bs. ${formatNum(value, decimals)}`;
}

export function formatPct(value: number, decimals: number = 2): string {
  return `${formatNum(value, decimals)}%`;
}

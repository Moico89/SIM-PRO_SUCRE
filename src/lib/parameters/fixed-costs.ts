import type { DataSourceMetadata, SystemParameters } from '@/types/database';

export type FixedCostSubconceptKey =
  | 'soat_monthly_bs'
  | 'municipal_tax_monthly_bs'
  | 'itv_monthly_bs'
  | 'union_fee_monthly_bs'
  | 'daily_roll_bs'
  | 'operating_card_monthly_bs'
  | 'third_party_insurance_monthly_bs';

export interface FixedCostSubconceptDefinition {
  key: FixedCostSubconceptKey;
  label: string;
  periodicityLabel: string;
  unitLabel: string;
  annualEquivalentHint?: string;
  isPerOperatingDay: boolean;
  defaultValue: number;
  defaultAnnualValue?: number;
}

/**
 * Valores semilla oficiales que reproducen exactamente Bs. 720,42/mes
 * (con 26 días operativos/mes):
 *   SOAT 445/12 + Impuesto 700/12 + ITV 30/12 + Sindicato 200
 *   + Rodaje (10 * 26) + Tarjeta Op. 150/12 + Seguro Terceros 150
 *   = 720,41666... -> Bs. 720,42
 */
export const FIXED_COST_SUBCONCEPTS: readonly FixedCostSubconceptDefinition[] = [
  {
    key: 'soat_monthly_bs',
    label: 'SOAT (Seguro Obligatorio)',
    periodicityLabel: 'Prorrateo mensual',
    unitLabel: 'Bs/mes',
    annualEquivalentHint: 'Base legal anual Bs. 445 / 12 meses',
    isPerOperatingDay: false,
    defaultValue: 445 / 12,
    defaultAnnualValue: 445,
  },
  {
    key: 'municipal_tax_monthly_bs',
    label: 'Impuesto Municipal Automotor',
    periodicityLabel: 'Prorrateo mensual',
    unitLabel: 'Bs/mes',
    annualEquivalentHint: 'Base anual Bs. 700 / 12 meses',
    isPerOperatingDay: false,
    defaultValue: 700 / 12,
    defaultAnnualValue: 700,
  },
  {
    key: 'itv_monthly_bs',
    label: 'Inspección Técnica Vehicular',
    periodicityLabel: 'Prorrateo mensual',
    unitLabel: 'Bs/mes',
    annualEquivalentHint: 'Base anual Bs. 30 / 12 meses',
    isPerOperatingDay: false,
    defaultValue: 30 / 12,
    defaultAnnualValue: 30,
  },
  {
    key: 'union_fee_monthly_bs',
    label: 'Cuota Sindical / Administración',
    periodicityLabel: 'Mensual',
    unitLabel: 'Bs/mes',
    isPerOperatingDay: false,
    defaultValue: 200.0,
  },
  {
    key: 'daily_roll_bs',
    label: 'Derecho de Rodaje / Parada',
    periodicityLabel: 'Diario × días operativos',
    unitLabel: 'Bs/día',
    isPerOperatingDay: true,
    defaultValue: 10.0,
  },
  {
    key: 'operating_card_monthly_bs',
    label: 'Tarjeta de Operación Municipal',
    periodicityLabel: 'Prorrateo mensual',
    unitLabel: 'Bs/mes',
    annualEquivalentHint: 'Base anual Bs. 150 / 12 meses',
    isPerOperatingDay: false,
    defaultValue: 150 / 12,
    defaultAnnualValue: 150,
  },
  {
    key: 'third_party_insurance_monthly_bs',
    label: 'Seguro Responsabilidad Civil Terceros',
    periodicityLabel: 'Mensual',
    unitLabel: 'Bs/mes',
    isPerOperatingDay: false,
    defaultValue: 150.0,
  },
];

export const DEFAULT_FIXED_COST_VALUES: Record<FixedCostSubconceptKey, number> = {
  soat_monthly_bs: 445 / 12,
  municipal_tax_monthly_bs: 700 / 12,
  itv_monthly_bs: 30 / 12,
  union_fee_monthly_bs: 200.0,
  daily_roll_bs: 10.0,
  operating_card_monthly_bs: 150 / 12,
  third_party_insurance_monthly_bs: 150.0,
};

export const FIXED_COST_KEYS: readonly FixedCostSubconceptKey[] = FIXED_COST_SUBCONCEPTS.map(
  (item) => item.key
);

export function isFixedCostSubconceptKey(field: string): field is FixedCostSubconceptKey {
  return (FIXED_COST_KEYS as readonly string[]).includes(field);
}

/**
 * Calcula el total mensual de otros costos fijos administrativos/seguros
 * a partir de los 7 subconceptos configurables.
 */
export function computeOtherFixedMonthly(
  params: Partial<SystemParameters>,
  operatingDaysOverride?: number
): number {
  const days = operatingDaysOverride ?? params.operating_days_month ?? 26;
  const soat = params.soat_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.soat_monthly_bs;
  const municipalTax =
    params.municipal_tax_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.municipal_tax_monthly_bs;
  const itv = params.itv_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.itv_monthly_bs;
  const unionFee = params.union_fee_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.union_fee_monthly_bs;
  const dailyRoll = params.daily_roll_bs ?? DEFAULT_FIXED_COST_VALUES.daily_roll_bs;
  const operatingCard =
    params.operating_card_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.operating_card_monthly_bs;
  const thirdParty =
    params.third_party_insurance_monthly_bs ??
    DEFAULT_FIXED_COST_VALUES.third_party_insurance_monthly_bs;

  const rawSum =
    soat + municipalTax + itv + unionFee + dailyRoll * days + operatingCard + thirdParty;
  return Number(rawSum.toFixed(2));
}

export const DEFAULT_DATA_SOURCES: Record<string, DataSourceMetadata> = {
  fuel_price_bs_l: {
    source_name: 'ANH / Línea base estudio Sucre',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre / Ecotraffic Consultoría',
  },
  fuel_efficiency_km_l: {
    source_name: 'Prueba de circuito urbano Nissan Civilian',
    source_date: '2026-12-01',
    source_responsible: 'Ecotraffic Consultoría',
  },
  maintenance_monthly_bs: {
    source_name: 'Planilla auditada v2 (52 ítems)',
    source_date: '2026-12-01',
    source_responsible: 'Mesa Técnica GAM Sucre / Ecotraffic',
  },
  driver_salary_bs: {
    source_name: 'Convenio laboral sector transporte Sucre',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
  fleet_active: {
    source_name: 'Padrón operativo en servicio regular',
    source_date: '2026-12-01',
    source_responsible: 'Dirección de Tráfico, Transporte y Vialidad',
  },
  turns_day: {
    source_name: 'Estudio de frecuencias y ciclos urbanos',
    source_date: '2026-12-01',
    source_responsible: 'Ecotraffic Consultoría',
  },
  operating_days_month: {
    source_name: 'Calendario de operación regular mensual',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
  demand_network_day: {
    source_name: 'Aforo integral expandido 32 rutas',
    source_date: '2026-12-01',
    source_responsible: 'Ecotraffic Consultoría',
  },
  km_network_day: {
    source_name: 'Medición satelital GPS conciliada',
    source_date: '2026-12-01',
    source_responsible: 'Ecotraffic Consultoría',
  },
  soat_monthly_bs: {
    source_name: 'Tarifario UNIVida SOAT transporte público',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
  municipal_tax_monthly_bs: {
    source_name: 'Registro RUAT / Impuesto Municipal',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
  itv_monthly_bs: {
    source_name: 'Arancel Inspección Técnica Vehicular',
    source_date: '2026-12-01',
    source_responsible: 'Policía Boliviana / ITV',
  },
  union_fee_monthly_bs: {
    source_name: 'Estructura administrativa sindical declarada',
    source_date: '2026-12-01',
    source_responsible: 'Federación de Choferes Sucre',
  },
  daily_roll_bs: {
    source_name: 'Aporte operativo diario / hoja de ruta',
    source_date: '2026-12-01',
    source_responsible: 'Federación de Choferes Sucre',
  },
  operating_card_monthly_bs: {
    source_name: 'Tasa municipal tarjeta de operación',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
  third_party_insurance_monthly_bs: {
    source_name: 'Cotización seguro RC terceros flota urbana',
    source_date: '2026-12-01',
    source_responsible: 'Ecotraffic Consultoría',
  },
  replacement_reserve_monthly_bs: {
    source_name: 'Configuración regulatoria opcional (base 0)',
    source_date: '2026-12-01',
    source_responsible: 'GAM Sucre',
  },
};

/**
 * Normaliza un objeto SystemParameters para garantizar que los subconceptos
 * de costos fijos, reserva de reposición y procedencia de datos existan siempre
 * con sus valores por defecto cuando provienen de un registro heredado.
 */
export function normalizeSystemParameters(raw: SystemParameters): SystemParameters {
  const soat = raw.soat_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.soat_monthly_bs;
  const municipalTax =
    raw.municipal_tax_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.municipal_tax_monthly_bs;
  const itv = raw.itv_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.itv_monthly_bs;
  const unionFee = raw.union_fee_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.union_fee_monthly_bs;
  const dailyRoll = raw.daily_roll_bs ?? DEFAULT_FIXED_COST_VALUES.daily_roll_bs;
  const operatingCard =
    raw.operating_card_monthly_bs ?? DEFAULT_FIXED_COST_VALUES.operating_card_monthly_bs;
  const thirdParty =
    raw.third_party_insurance_monthly_bs ??
    DEFAULT_FIXED_COST_VALUES.third_party_insurance_monthly_bs;

  const hasSubconcepts =
    raw.soat_monthly_bs !== undefined ||
    raw.municipal_tax_monthly_bs !== undefined ||
    raw.itv_monthly_bs !== undefined ||
    raw.union_fee_monthly_bs !== undefined ||
    raw.daily_roll_bs !== undefined ||
    raw.operating_card_monthly_bs !== undefined ||
    raw.third_party_insurance_monthly_bs !== undefined;

  const mergedOtherFixed = hasSubconcepts
    ? computeOtherFixedMonthly({
        ...raw,
        soat_monthly_bs: soat,
        municipal_tax_monthly_bs: municipalTax,
        itv_monthly_bs: itv,
        union_fee_monthly_bs: unionFee,
        daily_roll_bs: dailyRoll,
        operating_card_monthly_bs: operatingCard,
        third_party_insurance_monthly_bs: thirdParty,
      })
    : raw.other_fixed_monthly_bs;

  return {
    ...raw,
    soat_monthly_bs: soat,
    municipal_tax_monthly_bs: municipalTax,
    itv_monthly_bs: itv,
    union_fee_monthly_bs: unionFee,
    daily_roll_bs: dailyRoll,
    operating_card_monthly_bs: operatingCard,
    third_party_insurance_monthly_bs: thirdParty,
    other_fixed_monthly_bs: mergedOtherFixed,
    replacement_reserve_monthly_bs: raw.replacement_reserve_monthly_bs ?? 0,
    data_sources: {
      ...DEFAULT_DATA_SOURCES,
      ...(raw.data_sources ?? {}),
    },
  };
}

export function getDataSourceDisplay(
  params: SystemParameters,
  fieldKey: string
): DataSourceMetadata {
  const custom = params.data_sources?.[fieldKey];
  const fallback = DEFAULT_DATA_SOURCES[fieldKey];
  return {
    source_name: custom?.source_name?.trim() || fallback?.source_name || 'No registrado',
    source_date: custom?.source_date?.trim() || fallback?.source_date || 'No registrado',
    source_responsible:
      custom?.source_responsible?.trim() || fallback?.source_responsible || 'No registrado',
    updated_by: custom?.updated_by?.trim() || 'No registrado',
    updated_at: custom?.updated_at?.trim() || params.updated_at || 'No registrado',
  };
}

export type NavSectionId = 'inicio' | 'consola' | 'modulos' | 'rbac' | 'normativa' | 'contacto';

export type HeroScenarioId = 'tecnica' | 'social1' | 'social2' | 'vigente';

export interface HeroScenarioData {
  id: HeroScenarioId;
  shortLabel: string;
  badge: string;
  adultFareBs: number;
  weightedFareBs: number;
  regulatoryCoveragePct: number;
  monthlyRevenueBs: number;
  ownerCashflowBs: number;
  householdIncomeBs: number;
  statusText: string;
  accentClass: string;
  barColorClass: string;
}

export interface CovCostItem {
  id: string;
  label: string;
  detail: string;
  monthlyBs: number;
  sharePct: number;
  barColorClass: string;
  badgeTextClass: string;
}

export interface DieselSensitivityPoint {
  dieselPriceBs: number;
  label: string;
  regulatoryCostBs: number;
  weightedFareBs: number;
  adultTechnicalFareBs: number;
  deltaAdultPct: string;
}

export interface ConcertationActor {
  code: string;
  name: string;
  division: string;
  roleDescription: string;
  accentBgClass: string;
}

export interface RbacTier {
  id: string;
  levelLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  isFeatured: boolean;
  isDark: boolean;
  actionType: 'login' | 'demo';
  capabilities: readonly { text: string; included: boolean }[];
}

export interface TechnicalDocument {
  id: string;
  code: string;
  category: string;
  dateLabel: string;
  title: string;
  summary: string;
  metricHighlight: string;
  accentBadgeClass: string;
}

export const GAMS_BASELINE_METRICS = {
  dieselSeedBs: 17.95,
  adultTechnicalFareBs: 3.44,
  weightedTechnicalFareBs: 2.6818,
  fleetUnits: 987,
  dailyDemandPax: 265569,
  dailyNetworkKm: 82475,
  routesCount: 32,
  ipkSystem: 3.22,
  maintenanceMonthlyBs: 2840.17,
  maintenanceItemsCount: 52,
  regulatoryTotalBs: 18761.03,
  opexCashBs: 15289.73,
  capitalTotalBs: 3471.30,
} as const;

export const HERO_SCENARIOS: readonly HeroScenarioData[] = [
  {
    id: 'tecnica',
    shortLabel: 'Técnica Bs. 3,44',
    badge: 'EQUILIBRIO COV',
    adultFareBs: 3.44,
    weightedFareBs: 2.6818,
    regulatoryCoveragePct: 100.0,
    monthlyRevenueBs: 18761.08,
    ownerCashflowBs: 1818.35,
    householdIncomeBs: 5393.35,
    statusText: 'Cobertura exacta de OPEX, depreciación y WACC 11%',
    accentClass: 'text-[#E5A918]',
    barColorClass: 'bg-[#E5A918]',
  },
  {
    id: 'social1',
    shortLabel: 'Social 1 Bs. 3,80',
    badge: 'CONCERTACIÓN 1',
    adultFareBs: 3.80,
    weightedFareBs: 2.96,
    regulatoryCoveragePct: 110.4,
    monthlyRevenueBs: 20707.39,
    ownerCashflowBs: 3764.66,
    householdIncomeBs: 7339.66,
    statusText: 'Margen de capitalización para renovación de flota',
    accentClass: 'text-emerald-400',
    barColorClass: 'bg-emerald-500',
  },
  {
    id: 'social2',
    shortLabel: 'Social 2 Bs. 3,50',
    badge: 'RECOMENDADO',
    adultFareBs: 3.50,
    weightedFareBs: 2.79,
    regulatoryCoveragePct: 104.0,
    monthlyRevenueBs: 19518.11,
    ownerCashflowBs: 2575.38,
    householdIncomeBs: 6150.38,
    statusText: 'Equilibrio social ciudadano + sostenibilidad operativa',
    accentClass: 'text-[#E04438]',
    barColorClass: 'bg-[#E04438]',
  },
  {
    id: 'vigente',
    shortLabel: 'Vigente Bs. 4,50',
    badge: 'TARIFA ACTUAL',
    adultFareBs: 4.50,
    weightedFareBs: 3.505,
    regulatoryCoveragePct: 130.7,
    monthlyRevenueBs: 24520.06,
    ownerCashflowBs: 7577.33,
    householdIncomeBs: 11152.33,
    statusText: 'Referencia actual con excedente sobre costo técnico',
    accentClass: 'text-slate-200',
    barColorClass: 'bg-slate-400',
  },
];

export const COV_COST_BREAKDOWN: readonly CovCostItem[] = [
  {
    id: 'fuel',
    label: 'Combustible Diésel',
    detail: 'Bs. 17,95/l · 5,50 km/l (+15% ralentí)',
    monthlyBs: 8154.14,
    sharePct: 43.5,
    barColorClass: 'bg-[#E04438]',
    badgeTextClass: 'text-[#D32F2F]',
  },
  {
    id: 'labor',
    label: 'Laboral Conductor',
    detail: 'Haber básico + cargas sociales 8,33%',
    monthlyBs: 3575.00,
    sharePct: 19.1,
    barColorClass: 'bg-[#E5A918]',
    badgeTextClass: 'text-amber-700',
  },
  {
    id: 'capital',
    label: 'Depreciación + WACC 11%',
    detail: 'Reposición 120 meses + retorno capital',
    monthlyBs: 3471.30,
    sharePct: 18.5,
    barColorClass: 'bg-[#1F2328]',
    badgeTextClass: 'text-slate-800',
  },
  {
    id: 'maintenance',
    label: 'Mantenimiento Auditado v2',
    detail: 'Planilla 52 ítems Nissan Civilian',
    monthlyBs: 2840.17,
    sharePct: 15.1,
    barColorClass: 'bg-slate-500',
    badgeTextClass: 'text-slate-700',
  },
  {
    id: 'other-fixed',
    label: 'Otros Fijos & Seguros',
    detail: 'SOAT, inspección, administración',
    monthlyBs: 720.42,
    sharePct: 3.8,
    barColorClass: 'bg-slate-300',
    badgeTextClass: 'text-slate-600',
  },
];

export const DIESEL_SENSITIVITY_POINTS: readonly DieselSensitivityPoint[] = [
  {
    dieselPriceBs: 17.95,
    label: 'Semilla Oficial',
    regulatoryCostBs: 18761.03,
    weightedFareBs: 2.6818,
    adultTechnicalFareBs: 3.44,
    deltaAdultPct: 'Base 0,0%',
  },
  {
    dieselPriceBs: 19.25,
    label: 'Escenario Intermedio',
    regulatoryCostBs: 19351.58,
    weightedFareBs: 2.7662,
    adultTechnicalFareBs: 3.55,
    deltaAdultPct: '+3,2%',
  },
  {
    dieselPriceBs: 20.57,
    label: 'Tensión Diésel +14,6%',
    regulatoryCostBs: 19951.22,
    weightedFareBs: 2.8519,
    adultTechnicalFareBs: 3.66,
    deltaAdultPct: '+6,4%',
  },
];

export const CONCERTATION_ACTORS: readonly ConcertationActor[] = [
  {
    code: 'GAMS',
    name: 'GAM Sucre',
    division: 'Secretaría de Movilidad Urbana',
    roleDescription: 'Autoridad reguladora municipal encargada de la fiscalización tarifaria y cumplimiento de la R.M. 048/2026.',
    accentBgClass: 'bg-[#D32F2F] text-white',
  },
  {
    code: 'STU',
    name: 'Sindicatos de Transporte',
    division: 'Operadores Urbanos Sucre',
    roleDescription: 'Representación gremial de las 987 unidades en 32 rutas con validación de insumos y planilla Nissan Civilian.',
    accentBgClass: 'bg-[#1F2328] text-[#E5A918]',
  },
  {
    code: 'CS',
    name: 'Control Social / FEJUVE',
    division: 'Veeduría Ciudadana',
    roleDescription: 'Garante de la asequibilidad tarifaria para los 265.569 pasajeros diarios y tarifas diferenciadas sociales.',
    accentBgClass: 'bg-[#E5A918] text-[#181B20]',
  },
  {
    code: 'ECO',
    name: 'Consultoría Ecotraffic',
    division: 'Ingeniería & Econometría',
    roleDescription: 'Soporte metodológico independiente, calibración del motor COV y auditoría técnica de sensibilidad.',
    accentBgClass: 'bg-slate-700 text-white',
  },
];

export const RBAC_TIERS: readonly RbacTier[] = [
  {
    id: 'observador',
    levelLabel: 'Nivel Acceso Público',
    title: 'Observador Ciudadano / Control Social',
    subtitle: 'Transparencia abierta para FEJUVE, juntas vecinales y ciudadanía de Sucre.',
    ctaLabel: 'Consultar Portal Público',
    isFeatured: false,
    isDark: false,
    actionType: 'login',
    capabilities: [
      { text: 'Consulta de tarifa vigente vs técnica (Bs. 3,44)', included: true },
      { text: 'Visualización de estructura COV (Bs. 18.761,03/mes)', included: true },
      { text: 'Indicadores de red: 987 uds, 32 rutas, IPK 3,22', included: true },
      { text: 'Edición de parámetros de flota o diésel', included: false },
      { text: 'Exportación oficial de actas administrativas', included: false },
    ],
  },
  {
    id: 'mesa-tecnica',
    levelLabel: 'Operación Tripartita',
    title: 'Mesa Técnica Municipal & Gremial',
    subtitle: 'Espacio activo para técnicos GAMS, sindicatos y consultores en concertación.',
    ctaLabel: 'Ingresar al Simulador',
    isFeatured: true,
    isDark: false,
    actionType: 'demo',
    capabilities: [
      { text: 'Simulador COV en tiempo real (Diésel Bs. 17,95/l)', included: true },
      { text: 'Comparativa Social 1 (Bs. 3,80) y Social 2 (Bs. 3,50)', included: true },
      { text: 'Planilla de mantenimiento auditada (52 ítems)', included: true },
      { text: 'Matriz de sensibilidad Diésel y demanda', included: true },
      { text: 'Propuesta y registro de escenarios concertados', included: true },
    ],
  },
  {
    id: 'superadmin',
    levelLabel: 'Gobernanza Ejecutiva',
    title: 'Administración SuperAdmin GAMS',
    subtitle: 'Control normativo integral para Secretaría Municipal de Movilidad Urbana.',
    ctaLabel: 'Acceso Administrativo',
    isFeatured: false,
    isDark: true,
    actionType: 'login',
    capabilities: [
      { text: 'Bloqueo normativo oficial de parámetros semilla', included: true },
      { text: 'Gestión de roles RBAC e instituciones acreditadas', included: true },
      { text: 'Bitácora inmutable de auditoría con trazabilidad', included: true },
      { text: 'Exportación oficial PDF y Excel homologado', included: true },
      { text: 'Auditoría integral por ruta y categoría social', included: true },
    ],
  },
];

export const TECHNICAL_DOCUMENTS: readonly TechnicalDocument[] = [
  {
    id: 'rm-048',
    code: 'R.M. 048/2026',
    category: 'Normativa',
    dateLabel: 'Marco Vigente 2026',
    title: 'Resolución Municipal R.M. 048/2026 y Gobernanza Tarifaria',
    summary: 'Lineamientos institucionales del Gobierno Autónomo Municipal de Sucre para la revisión técnica transparente y participación del Control Social.',
    metricHighlight: '987 Uds · 32 Rutas',
    accentBadgeClass: 'bg-[#D32F2F] text-white',
  },
  {
    id: 'cov-structure',
    code: 'COV-SUCRE-v3.3',
    category: 'Econometría',
    dateLabel: 'Calibración Oficial',
    title: 'Estructura COV Calibrada: OPEX, Depreciación y WACC 11%',
    summary: 'Desglose paramétrico que fija el Costo Regulatorio Total en Bs. 18.761,03/mes y determina la Tarifa Ponderada Técnica en Bs. 2,6818.',
    metricHighlight: 'Bs. 18.761,03 / mes',
    accentBadgeClass: 'bg-[#E5A918] text-[#181B20]',
  },
  {
    id: 'maint-52',
    code: 'NISSAN-52-V2',
    category: 'Auditoría Flota',
    dateLabel: 'Planilla Validada',
    title: 'Auditoría Técnica de 52 Ítems — Flota Nissan Civilian',
    summary: 'Validación física y presupuestaria de repuestos, lubricantes y mano de obra mecánica con techo auditado de Bs. 2.840,17/mes por unidad.',
    metricHighlight: 'Bs. 2.840,17 / mes',
    accentBadgeClass: 'bg-[#1F2328] text-white',
  },
  {
    id: 'sensitivity',
    code: 'SENS-DIESEL',
    category: 'Sensibilidad',
    dateLabel: 'Prueba de Estrés',
    title: 'Curva de Sensibilidad ante Variación del Diésel Oil',
    summary: 'Evaluación del impacto directo sobre la tarifa técnica adulto desde la semilla Bs. 17,95/l (Bs. 3,44) hasta escenarios de Bs. 20,57/l (Bs. 3,66).',
    metricHighlight: 'Bs. 17,95 → Bs. 20,57/l',
    accentBadgeClass: 'bg-slate-700 text-white',
  },
];

export const NAV_LINKS: readonly { id: NavSectionId; label: string; href: string }[] = [
  { id: 'inicio', label: 'Inicio', href: '#inicio' },
  { id: 'consola', label: 'Consola COV', href: '#consola' },
  { id: 'modulos', label: 'Módulos', href: '#modulos' },
  { id: 'rbac', label: 'Niveles RBAC', href: '#rbac' },
  { id: 'normativa', label: 'Normativa', href: '#normativa' },
  { id: 'contacto', label: 'Contacto', href: '#contacto' },
];

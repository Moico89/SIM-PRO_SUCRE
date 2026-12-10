export type NavSectionId = 'inicio' | 'consola' | 'modulos' | 'rbac' | 'normativa' | 'contacto';

export type OfficialTariffId =
  | 'adulto'
  | 'adulto-mayor'
  | 'universitario'
  | 'colegial'
  | 'escolar'
  | 'discapacidad';

export interface OfficialTariffCategory {
  id: OfficialTariffId;
  shortLabel: string;
  label: string;
  fareBs: number;
  fareDisplay: string;
  socialDiscountPct: number;
  socialDiscountLabel: string;
  protectionStatus: string;
  legalBasis: string;
  eligibilityNote: string;
  accentTextClass: string;
  barColorClass: string;
  badgeClass: string;
}

export interface SucreCorridorNode {
  id: string;
  label: string;
  sectorTag: string;
  cx: number;
  cy: number;
  labelX: number;
  labelY: number;
  labelAnchor: 'start' | 'middle' | 'end';
  isPrimaryHub: boolean;
}

export type CovPillarId =
  | 'costos-variables'
  | 'costos-fijos'
  | 'mantenimiento-52'
  | 'capital-depreciacion';

export interface CovArchitecturePillar {
  id: CovPillarId;
  code: string;
  shortTitle: string;
  title: string;
  tag: string;
  accentHex: string;
  badgeClass: string;
  summary: string;
  auditCriteria: readonly string[];
  governanceOutput: string;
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

export const GAMS_STRUCTURAL_METRICS = {
  resolutionCode: 'R.M. 048/2026',
  routesCount: 32,
  fleetUnits: 987,
  maintenanceItemsCount: 52,
  tariffCategoriesCount: 6,
  auditHashStandard: 'SHA-256',
} as const;

export const OFFICIAL_TARIFF_CATEGORIES: readonly OfficialTariffCategory[] = [
  {
    id: 'adulto',
    shortLabel: 'Adulto',
    label: 'Tarifa Adulto (General)',
    fareBs: 4.0,
    fareDisplay: 'Bs. 4,00',
    socialDiscountPct: 0,
    socialDiscountLabel: 'Tarifa Base Legal',
    protectionStatus: 'Referencia Base R.M. 048/2026',
    legalBasis: 'Resolución Municipal R.M. 048/2026 · Escala General Urbana',
    eligibilityNote: 'Aplicable a pasajeros mayores de edad en las 32 rutas del transporte público urbano de Sucre.',
    accentTextClass: 'text-[#E5A918]',
    barColorClass: 'bg-[#E5A918]',
    badgeClass: 'bg-[#E5A918]/15 text-[#E5A918] border-[#E5A918]/40',
  },
  {
    id: 'adulto-mayor',
    shortLabel: 'Adulto Mayor',
    label: 'Tarifa Adulto Mayor',
    fareBs: 3.0,
    fareDisplay: 'Bs. 3,00',
    socialDiscountPct: 25,
    socialDiscountLabel: '25% Descuento Social',
    protectionStatus: 'Protección Preferencial',
    legalBasis: 'R.M. 048/2026 · Ley Nacional N.° 369 de las Personas Adultas Mayores',
    eligibilityNote: 'Descuento legal del 25% respecto a la tarifa adulto para ciudadanos a partir de los 60 años.',
    accentTextClass: 'text-amber-300',
    barColorClass: 'bg-amber-400',
    badgeClass: 'bg-amber-400/15 text-amber-300 border-amber-400/40',
  },
  {
    id: 'universitario',
    shortLabel: 'Universitario',
    label: 'Tarifa Universitaria',
    fareBs: 2.0,
    fareDisplay: 'Bs. 2,00',
    socialDiscountPct: 50,
    socialDiscountLabel: '50% Descuento Social',
    protectionStatus: 'Equidad Educación Superior',
    legalBasis: 'R.M. 048/2026 · Tarifa Diferenciada Educación Superior',
    eligibilityNote: 'Cobertura del 50% de protección social para estudiantes universitarios e institutos acreditados.',
    accentTextClass: 'text-sky-300',
    barColorClass: 'bg-sky-400',
    badgeClass: 'bg-sky-400/15 text-sky-300 border-sky-400/40',
  },
  {
    id: 'colegial',
    shortLabel: 'Colegial',
    label: 'Tarifa Colegial (Secundaria)',
    fareBs: 1.0,
    fareDisplay: 'Bs. 1,00',
    socialDiscountPct: 75,
    socialDiscountLabel: '75% Descuento Social',
    protectionStatus: 'Protección Estudiantil',
    legalBasis: 'R.M. 048/2026 · Educación Secundaria Regular',
    eligibilityNote: 'Protección del 75% sobre la tarifa base para estudiantes de nivel secundario con acreditación escolar vigente.',
    accentTextClass: 'text-[#E04438]',
    barColorClass: 'bg-[#E04438]',
    badgeClass: 'bg-[#E04438]/15 text-red-300 border-[#E04438]/40',
  },
  {
    id: 'escolar',
    shortLabel: 'Escolar',
    label: 'Tarifa Escolar (Primaria)',
    fareBs: 1.0,
    fareDisplay: 'Bs. 1,00',
    socialDiscountPct: 75,
    socialDiscountLabel: '75% Descuento Social',
    protectionStatus: 'Alta Protección Infantil',
    legalBasis: 'R.M. 048/2026 · Educación Primaria Municipal',
    eligibilityNote: 'Protección del 75% sobre la tarifa base para niños y niñas en etapa escolar primaria.',
    accentTextClass: 'text-emerald-300',
    barColorClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'discapacidad',
    shortLabel: 'Discapacidad / <5',
    label: 'Discapacidad y Menores de 5 Años',
    fareBs: 0.0,
    fareDisplay: 'Bs. 0,00',
    socialDiscountPct: 100,
    socialDiscountLabel: '100% Gratuito',
    protectionStatus: 'Gratuidad Total Garantizada',
    legalBasis: 'R.M. 048/2026 · Inclusión y Accesibilidad Universal',
    eligibilityNote: 'Pasaje gratuito (Bs. 0,00) garantizado por normativa municipal para personas con discapacidad y menores de 5 años.',
    accentTextClass: 'text-emerald-400',
    barColorClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
  },
];

export const SUCRE_CORRIDOR_NODES: readonly SucreCorridorNode[] = [
  {
    id: 'san-juanillo',
    label: 'San Juanillo',
    sectorTag: 'Norte',
    cx: 62,
    cy: 30,
    labelX: 62,
    labelY: 16,
    labelAnchor: 'middle',
    isPrimaryHub: false,
  },
  {
    id: 'mercado-campesino',
    label: 'Mercado Campesino',
    sectorTag: 'Este',
    cx: 268,
    cy: 32,
    labelX: 268,
    labelY: 18,
    labelAnchor: 'middle',
    isPrimaryHub: false,
  },
  {
    id: 'plaza-25',
    label: 'Plaza 25 de Mayo',
    sectorTag: 'Centro Histórico',
    cx: 166,
    cy: 64,
    labelX: 166,
    labelY: 88,
    labelAnchor: 'middle',
    isPrimaryHub: true,
  },
  {
    id: 'el-rollo',
    label: 'El Rollo',
    sectorTag: 'Sur-Este',
    cx: 292,
    cy: 96,
    labelX: 292,
    labelY: 112,
    labelAnchor: 'end',
    isPrimaryHub: false,
  },
];

export const COV_ARCHITECTURE_PILLARS: readonly CovArchitecturePillar[] = [
  {
    id: 'costos-variables',
    code: 'COV-01',
    shortTitle: 'Costos Variables',
    title: 'Costos Variables de Operación',
    tag: 'Proporcional al Kilometraje',
    accentHex: '#E04438',
    badgeClass: 'bg-red-50 text-[#D32F2F] border-red-200',
    summary:
      'Modela los insumos directamente dependientes del recorrido diario en las 32 rutas urbanas y la topografía de pendientes de Sucre.',
    auditCriteria: [
      'Consumo energético por kilómetro efectivo y factor de ralentí urbano.',
      'Lubricantes, filtros de operación y desgaste de neumáticos según relieve.',
      'Parámetros configurables dentro del simulador con respaldo documental.',
    ],
    governanceOutput: 'Alimenta el componente variable por kilómetro del núcleo Tarify OS COV.',
  },
  {
    id: 'costos-fijos',
    code: 'COV-02',
    shortTitle: 'Costos Fijos',
    title: 'Costos Fijos y Laborales',
    tag: 'Estructura Permanente',
    accentHex: '#E5A918',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    summary:
      'Integra las obligaciones laborales, sociales, administrativas y de aseguramiento exigidas por normativa para la operación regular.',
    auditCriteria: [
      'Remuneración de conducción y provisiones de beneficios sociales vigentes.',
      'Seguros obligatorios (SOAT), inspección técnica vehicular y patentes.',
      'Gastos administrativos y de control operativo de las 987 unidades.',
    ],
    governanceOutput: 'Establece el piso de sostenibilidad mensual independiente de la estacionalidad.',
  },
  {
    id: 'mantenimiento-52',
    code: 'COV-03',
    shortTitle: 'Planilla 52 Ítems',
    title: 'Planilla Mantenimiento 52 Ítems',
    tag: 'Auditoría Mecánica',
    accentHex: '#1F2328',
    badgeClass: 'bg-slate-100 text-[#1F2328] border-slate-300',
    summary:
      'Planilla técnica desagregada en 52 ítems auditables que separa intervenciones preventivas, correctivas y repuestos críticos de flota.',
    auditCriteria: [
      'Desglose itemizado de tren motriz, frenos, suspensión y sistema eléctrico.',
      'Periodicidad de recambio validada en mesa técnica tripartita.',
      'Verificación de precios de mercado local con trazabilidad histórica.',
    ],
    governanceOutput: 'Elimina estimaciones globales opacas mediante evidencia mecánica auditable.',
  },
  {
    id: 'capital-depreciacion',
    code: 'COV-04',
    shortTitle: 'Capital y Flota',
    title: 'Capital y Depreciación de Flota',
    tag: 'Renovación Sostenible',
    accentHex: '#047857',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    summary:
      'Cuantifica la reposición ordenada del parque automotor y el costo de oportunidad del capital invertido en el servicio público.',
    auditCriteria: [
      'Horizonte de vida útil técnica y valor residual homologado de flota.',
      'Reserva de depreciación destinada a renovación de unidades urbanas.',
      'Retorno regulatorio sobre capital auditado bajo metodología municipal.',
    ],
    governanceOutput: 'Garantiza continuidad del servicio y modernización gradual del transporte.',
  },
];

export const CONCERTATION_ACTORS: readonly ConcertationActor[] = [
  {
    code: 'GAMS',
    name: 'GAM Sucre',
    division: 'Secretaría de Movilidad Urbana',
    roleDescription:
      'Autoridad reguladora municipal encargada de la fiscalización tarifaria y cumplimiento estricto de la R.M. 048/2026.',
    accentBgClass: 'bg-[#D32F2F] text-white',
  },
  {
    code: 'STU',
    name: 'Sindicatos de Transporte',
    division: 'Operadores Urbanos Sucre',
    roleDescription:
      'Representación gremial de las 987 unidades en 32 rutas urbanas con validación de insumos y planilla de 52 ítems.',
    accentBgClass: 'bg-[#1F2328] text-[#E5A918]',
  },
  {
    code: 'CS',
    name: 'Control Social / FEJUVE',
    division: 'Veeduría Ciudadana',
    roleDescription:
      'Garante de la transparencia metodológica y de las 6 categorías sociales establecidas en la R.M. 048/2026.',
    accentBgClass: 'bg-[#E5A918] text-[#181B20]',
  },
  {
    code: 'TEC',
    name: 'Consultoría Técnica',
    division: 'Ingeniería & Econometría',
    roleDescription:
      'Soporte metodológico independiente, calibración estructural del motor COV y auditoría técnica de parámetros.',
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
      { text: 'Consulta del Tarifario Oficial R.M. 048/2026 (6 categorías)', included: true },
      { text: 'Visualización de la arquitectura metodológica COV (4 pilares)', included: true },
      { text: 'Indicadores estructurales de red: 32 rutas y 987 unidades', included: true },
      { text: 'Edición de parámetros internos del simulador', included: false },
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
      { text: 'Simulador econométrico COV en tiempo real multi-escenario', included: true },
      { text: 'Auditoría interactiva de la planilla técnica de 52 ítems', included: true },
      { text: 'Evaluación de equilibrio para las 6 categorías R.M. 048/2026', included: true },
      { text: 'Análisis de sensibilidad paramétrica en entorno aislado', included: true },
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
      { text: 'Bitácora inmutable con sellado criptográfico SHA-256', included: true },
      { text: 'Exportación oficial PDF y Excel homologado', included: true },
      { text: 'Auditoría integral de las 32 rutas y 987 unidades', included: true },
    ],
  },
];

export const TECHNICAL_DOCUMENTS: readonly TechnicalDocument[] = [
  {
    id: 'rm-048',
    code: 'R.M. 048/2026',
    category: 'Normativa Vigente',
    dateLabel: 'Marco Legal 2026',
    title: 'Resolución Municipal R.M. 048/2026 y Escala Tarifaria Oficial',
    summary:
      'Fija la escala legal vigente en Sucre para las 6 categorías sociales (Adulto Bs. 4,00; Adulto Mayor Bs. 3,00; Universitario Bs. 2,00; Colegial Bs. 1,00; Escolar Bs. 1,00; Discapacidad y <5 años Bs. 0,00).',
    metricHighlight: '6 Categorías · Bs. 4,00 → Bs. 0,00',
    accentBadgeClass: 'bg-[#D32F2F] text-white',
  },
  {
    id: 'cov-methodology',
    code: 'MET-COV-GAMS',
    category: 'Metodología COV',
    dateLabel: 'Estándar Econométrico',
    title: 'Metodología Oficial de Costo de Operación Vehicular (COV)',
    summary:
      'Marco paramétrico de 4 pilares (Costos Variables, Costos Fijos, Mantenimiento 52 Ítems y Capital/Depreciación) auditable por la Comisión Tarifaria Municipal.',
    metricHighlight: '4 Pilares Auditables',
    accentBadgeClass: 'bg-[#E5A918] text-[#181B20]',
  },
  {
    id: 'maint-52',
    code: 'PLANILLA-52',
    category: 'Auditoría Flota',
    dateLabel: 'Estándar Técnico',
    title: 'Planilla Técnica de Mantenimiento de 52 Ítems',
    summary:
      'Estructura desagregada de repuestos, lubricantes y mantenimiento preventivo/correctivo aplicada a las 987 unidades que operan en las 32 rutas urbanas de Sucre.',
    metricHighlight: '52 Ítems · 987 Uds',
    accentBadgeClass: 'bg-[#1F2328] text-white',
  },
  {
    id: 'audit-sha256',
    code: 'AUDIT-SHA256',
    category: 'Trazabilidad',
    dateLabel: 'Integridad Digital',
    title: 'Bitácora Inmutable y Sellado Criptográfico SHA-256',
    summary:
      'Protocolo de auditoría que registra cada sesión de modelación, usuario RBAC y acta exportada mediante huella digital criptográfica verificable.',
    metricHighlight: 'Sellado SHA-256',
    accentBadgeClass: 'bg-emerald-700 text-white',
  },
];

export const NAV_LINKS: readonly { id: NavSectionId; label: string; href: string }[] = [
  { id: 'inicio', label: 'Inicio', href: '#inicio' },
  { id: 'consola', label: 'Arquitectura COV', href: '#consola' },
  { id: 'modulos', label: 'Mesa Tripartita', href: '#modulos' },
  { id: 'rbac', label: 'Niveles RBAC', href: '#rbac' },
  { id: 'normativa', label: 'Normativa', href: '#normativa' },
  { id: 'contacto', label: 'Contacto', href: '#contacto' },
];

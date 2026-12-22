import { z } from 'zod';

export const PARAMETER_FIELD_VALUES = [
  'fuel_price_bs_l',
  'fuel_efficiency_km_l',
  'maintenance_monthly_bs',
  'driver_salary_bs',
  'fleet_active',
  'turns_day',
  'operating_days_month',
  'demand_network_day',
  'km_network_day',
  'soat_monthly_bs',
  'municipal_tax_monthly_bs',
  'itv_monthly_bs',
  'union_fee_monthly_bs',
  'daily_roll_bs',
  'operating_card_monthly_bs',
  'third_party_insurance_monthly_bs',
  'replacement_reserve_monthly_bs',
] as const;

export type EditableParameterField = (typeof PARAMETER_FIELD_VALUES)[number];

export interface ParameterRangeSpec {
  min: number;
  max: number;
  label: string;
  unit: string;
  allowZero: boolean;
}

export const PARAMETER_RANGES: Record<EditableParameterField, ParameterRangeSpec> = {
  fuel_price_bs_l: {
    min: 0.1,
    max: 100,
    label: 'Precio de combustible',
    unit: 'Bs/litro',
    allowZero: false,
  },
  fuel_efficiency_km_l: {
    min: 0.5,
    max: 50,
    label: 'Rendimiento de combustible',
    unit: 'km/litro',
    allowZero: false,
  },
  maintenance_monthly_bs: {
    min: 50,
    max: 50000,
    label: 'Mantenimiento mensual auditado',
    unit: 'Bs/mes',
    allowZero: false,
  },
  driver_salary_bs: {
    min: 500,
    max: 30000,
    label: 'Salario mensual conductor',
    unit: 'Bs/mes',
    allowZero: false,
  },
  fleet_active: {
    min: 1,
    max: 100000,
    label: 'Flota activa en servicio',
    unit: 'vehículos',
    allowZero: false,
  },
  turns_day: {
    min: 0.5,
    max: 20,
    label: 'Vueltas por día por unidad',
    unit: 'vueltas/día',
    allowZero: false,
  },
  operating_days_month: {
    min: 1,
    max: 31,
    label: 'Días operativos al mes',
    unit: 'días/mes',
    allowZero: false,
  },
  demand_network_day: {
    min: 100,
    max: 5000000,
    label: 'Demanda diaria de red',
    unit: 'pasajeros/día',
    allowZero: false,
  },
  km_network_day: {
    min: 100,
    max: 5000000,
    label: 'Producción diaria de red (GPS)',
    unit: 'km/día',
    allowZero: false,
  },
  soat_monthly_bs: {
    min: 0,
    max: 5000,
    label: 'SOAT prorrateado mensual',
    unit: 'Bs/mes',
    allowZero: true,
  },
  municipal_tax_monthly_bs: {
    min: 0,
    max: 5000,
    label: 'Impuesto municipal automotor mensual',
    unit: 'Bs/mes',
    allowZero: true,
  },
  itv_monthly_bs: {
    min: 0,
    max: 2000,
    label: 'Inspección Técnica Vehicular mensual',
    unit: 'Bs/mes',
    allowZero: true,
  },
  union_fee_monthly_bs: {
    min: 0,
    max: 5000,
    label: 'Cuota sindical / administrativa mensual',
    unit: 'Bs/mes',
    allowZero: true,
  },
  daily_roll_bs: {
    min: 0,
    max: 500,
    label: 'Derecho de rodaje diario',
    unit: 'Bs/día',
    allowZero: true,
  },
  operating_card_monthly_bs: {
    min: 0,
    max: 2000,
    label: 'Tarjeta de operación municipal mensual',
    unit: 'Bs/mes',
    allowZero: true,
  },
  third_party_insurance_monthly_bs: {
    min: 0,
    max: 5000,
    label: 'Seguro responsabilidad civil terceros',
    unit: 'Bs/mes',
    allowZero: true,
  },
  replacement_reserve_monthly_bs: {
    min: 0,
    max: 50000,
    label: 'Reserva o provisión para reposición',
    unit: 'Bs/mes',
    allowZero: true,
  },
};

export const UpdateParameterSchema = z
  .object({
    sessionId: z.string().min(1, 'Identificador de sesión requerido'),
    parameterId: z.string().min(1, 'Identificador de parámetro requerido'),
    field: z.enum(PARAMETER_FIELD_VALUES),
    newValue: z.number().finite('El valor debe ser un número válido y finito'),
    justification: z
      .string()
      .min(
        10,
        'La justificación técnica debe contener al menos 10 caracteres para cumplir con la auditoría municipal'
      ),
    sourceName: z.string().max(200, 'Nombre de fuente demasiado largo').optional(),
    sourceDate: z.string().max(40, 'Fecha de fuente inválida').optional(),
    sourceResponsible: z.string().max(150, 'Responsable de fuente demasiado largo').optional(),
  })
  .superRefine((data, ctx) => {
    const spec = PARAMETER_RANGES[data.field];
    if (!spec.allowZero && data.newValue <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['newValue'],
        message: `${spec.label} debe ser estrictamente mayor a 0 (${spec.min} – ${spec.max} ${spec.unit}).`,
      });
      return;
    }
    if (data.newValue < spec.min || data.newValue > spec.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['newValue'],
        message: `${spec.label} fuera de rango permitido: debe estar entre ${spec.min} y ${spec.max} ${spec.unit}.`,
      });
    }
  });

export type UpdateParameterInput = z.infer<typeof UpdateParameterSchema>;

import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  DEFAULT_FIXED_COST_VALUES,
  computeOtherFixedMonthly,
  getDataSourceDisplay,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';
import { UpdateParameterSchema } from '@/lib/validations/parameters';
import { parseAndValidateImportWorkbook } from '@/lib/import/excel-import';
import { calculateTariffSystem } from '@/lib/engine/calculator';
import type { TariffCalculationInput } from '@/lib/engine/types';
import type { SystemParameters } from '@/types/database';

const BASELINE_INPUT: TariffCalculationInput = {
  fleetActive: 987.0,
  kmNetworkDay: 82475.0,
  demandNetworkDay: 265569.0,
  operatingDaysMonth: 26,
  turnsDay: 3.0,
  fuelType: {
    code: 'diesel',
    name: 'Diésel Oil',
    unit: 'litros',
    co2EmissionFactor: 2.68,
  },
  fuelPricePerUnit: 17.95,
  fuelEfficiency: 5.5,
  idleCongestionFactor: 0.15,
  driverSalary: 3300.0,
  laborChargesFactor: 0.0833333333,
  driversPerVehicle: 1,
  maintenanceMonthly: 2840.17,
  maintenanceVarShare: 0.2513736712,
  maintenanceFixedShare: 0.7486263288,
  otherFixedMonthly: 720.42,
  vehicleReplacementValue: 198360.0,
  vehicleResidualValue: 0.0,
  vehicleUsefulLifeMonths: 120,
  capitalReturnRateAnnual: 0.11,
  fareCategories: [
    { name: 'Adultos', demandShare: 0.58, dailyTrips: 154030, fareCurrentBs: 4.5, fareSocialBs: 3.5 },
    { name: 'Adultos mayores', demandShare: 0.07, dailyTrips: 18590, fareCurrentBs: 3.5, fareSocialBs: 2.5 },
    { name: 'Universitarios', demandShare: 0.18, dailyTrips: 47802, fareCurrentBs: 2.5, fareSocialBs: 2.0 },
    { name: 'Colegiales', demandShare: 0.1, dailyTrips: 26557, fareCurrentBs: 1.5, fareSocialBs: 1.5 },
    { name: 'Escolares', demandShare: 0.05, dailyTrips: 13278, fareCurrentBs: 1.0, fareSocialBs: 1.5 },
    { name: 'Discapacidad / menores de 5', demandShare: 0.02, dailyTrips: 5311, fareCurrentBs: 0.0, fareSocialBs: 0.0 },
  ],
};

describe('WO-2026-12-22-SICOES-01 · Evidencia reproducible SICOES CM-291/26', () => {
  it('1. Suma de costos fijos administrativos por defecto equivale exactamente a Bs. 720,42/mes', () => {
    const total = computeOtherFixedMonthly(DEFAULT_FIXED_COST_VALUES, 26);
    expect(total).toBeCloseTo(720.42, 2);
  });

  it('2. Delta SOAT 445 -> 500/año (+4,5833/mes) eleva other_fixed a Bs. 725,00/mes y Costo Regulatorio en +4,58/mes', () => {
    const updatedOtherFixed = computeOtherFixedMonthly(
      {
        ...DEFAULT_FIXED_COST_VALUES,
        soat_monthly_bs: 500 / 12,
      },
      26
    );
    expect(updatedOtherFixed).toBe(725.0);

    const baseOut = calculateTariffSystem(BASELINE_INPUT);
    const updatedOut = calculateTariffSystem({
      ...BASELINE_INPUT,
      otherFixedMonthly: updatedOtherFixed,
    });
    expect(updatedOut.costs.totalRegulatory - baseOut.costs.totalRegulatory).toBeCloseTo(4.58, 2);
  });

  it('3. Reserva de reposición separada (500 Bs/mes) incrementa exactamente +500,00 el Costo Regulatorio', () => {
    const baseOut = calculateTariffSystem({ ...BASELINE_INPUT, replacementReserveMonthly: 0 });
    const withReserve = calculateTariffSystem({
      ...BASELINE_INPUT,
      replacementReserveMonthly: 500,
    });

    expect(withReserve.costs.replacementReserve).toBe(500);
    expect(withReserve.costs.totalRegulatory - baseOut.costs.totalRegulatory).toBeCloseTo(500.0, 2);
  });

  it('4. Validación de rangos rechaza fuel_price=500 en español y acepta línea base 17,95', () => {
    const invalid = UpdateParameterSchema.safeParse({
      sessionId: 'a0000000-0000-0000-0000-000000000001',
      parameterId: 'b0000000-0000-0000-0000-000000000001',
      field: 'fuel_price_bs_l',
      newValue: 500,
      justification: 'Prueba de validación de rango fuera de límite',
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.errors[0].message).toMatch(/rango|entre/i);
    }

    const valid = UpdateParameterSchema.safeParse({
      sessionId: 'a0000000-0000-0000-0000-000000000001',
      parameterId: 'b0000000-0000-0000-0000-000000000001',
      field: 'fuel_price_bs_l',
      newValue: 17.95,
      justification: 'Línea base oficial calibrada Sucre (Diésel Bs. 17,95/l)',
    });
    expect(valid.success).toBe(true);
  });

  it('5. Importación válida acepta workbook en memoria con hoja PARAMETROS correcta', () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['parametro', 'valor', 'unidad', 'fuente', 'fecha', 'responsable'],
      ['fuel_price_bs_l', 18.5, 'Bs/litro', 'ANH Test', '2026-12-22', 'GAM Sucre'],
      ['soat_monthly_bs', 41.6667, 'Bs/mes', 'UNIVida', '2026-12-22', 'GAM Sucre'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'PARAMETROS');
    const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const result = parseAndValidateImportWorkbook(buffer, {
      sessionId: 'a0000000-0000-0000-0000-000000000001',
      parameterId: 'b0000000-0000-0000-0000-000000000001',
      justification: 'Carga masiva válida de parámetros',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].field).toBe('fuel_price_bs_l');
    expect(result.rows[0].newValue).toBe(18.5);
  });

  it('6. Importación atómica rechaza celda no numérica con error de Fila 3 sin permitir aplicación parcial', () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['parametro', 'valor', 'unidad'],
      ['fuel_price_bs_l', 18.5, 'Bs/litro'],
      ['driver_salary_bs', 'NO_ES_NUMERO', 'Bs/mes'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'PARAMETROS');
    const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const result = parseAndValidateImportWorkbook(buffer, {
      sessionId: 'a0000000-0000-0000-0000-000000000001',
      parameterId: 'b0000000-0000-0000-0000-000000000001',
      justification: 'Prueba de rechazo atómico en importación',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message).toMatch(/^Fila 3:/);
  });

  it("7. Procedencia de datos devuelve 'No registrado' cuando el campo carece de fuente", () => {
    const emptyParams = normalizeSystemParameters({
      id: 'b0000000-0000-0000-0000-000000000001',
      session_id: 'a0000000-0000-0000-0000-000000000001',
      fleet_active: 987,
      km_network_day: 82475,
      demand_network_day: 265569,
      operating_days_month: 26,
      turns_day: 3,
      fuel_efficiency_km_l: 5.5,
      idle_congestion_factor: 0.15,
      fuel_price_bs_l: 17.95,
      driver_salary_bs: 3300,
      labor_charges_factor: 0.0833333333,
      maintenance_monthly_bs: 2840.17,
      maintenance_var_share: 0.2513736712,
      maintenance_fixed_share: 0.7486263288,
      other_fixed_monthly_bs: 720.42,
      vehicle_replacement_value_bs: 198360,
      vehicle_residual_value_bs: 0,
      vehicle_useful_life_months: 120,
      capital_return_rate_annual: 0.11,
      threshold_laspeyres: 0.05,
      is_locked: false,
      version: 1,
      created_at: '2026-12-22T00:00:00.000Z',
      updated_at: '2026-12-22T00:00:00.000Z',
    } as SystemParameters);

    const display = getDataSourceDisplay(emptyParams, 'campo_inexistente_sin_fuente');
    expect(display.source_name).toBe('No registrado');
    expect(display.source_date).toBe('No registrado');
    expect(display.source_responsible).toBe('No registrado');
  });

  it('8. Calibración congelada reproduce exactamente 3.4431 / 2.6818 / 18761.03 / 15289.73 / 2840.17', () => {
    const out = calculateTariffSystem(BASELINE_INPUT);
    expect(out.technicalAdultFare.toFixed(4)).toBe('3.4431');
    expect(out.weightedTechnicalFare.toFixed(4)).toBe('2.6818');
    expect(out.costs.totalRegulatory.toFixed(2)).toBe('18761.03');
    expect(out.costs.opexCash.toFixed(2)).toBe('15289.73');
    expect((out.costs.maintenanceVariable + out.costs.maintenanceFixed).toFixed(2)).toBe('2840.17');
  });
});

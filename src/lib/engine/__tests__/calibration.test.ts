import { describe, expect, it } from 'vitest';
import { calculateTariffSystem } from '../calculator';
import type { TariffCalculationInput } from '../types';

const sucreNissanBaseline: TariffCalculationInput = {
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

describe('Calibración Oficial Sucre — Motor Tarifario Universal (Diésel Bs. 17,95/l)', () => {
  it('reproduce exactamente los indicadores maestros de la planilla oficial', () => {
    const result = calculateTariffSystem(sucreNissanBaseline);

    expect(result.ipkSystem.toFixed(4)).toBe('3.2200');
    expect(result.costs.fuel.toFixed(2)).toBe('8154.14');
    expect(result.costs.laborTotal.toFixed(2)).toBe('3575.00');
    expect((result.costs.maintenanceVariable + result.costs.maintenanceFixed).toFixed(2)).toBe('2840.17');
    expect(result.costs.opexCash.toFixed(2)).toBe('15289.73');
    expect(result.costs.totalRegulatory.toFixed(2)).toBe('18761.03');
    expect(result.weightedTechnicalFare.toFixed(4)).toBe('2.6818');
    expect(result.technicalAdultFare.toFixed(4)).toBe('3.4431');
  });
});

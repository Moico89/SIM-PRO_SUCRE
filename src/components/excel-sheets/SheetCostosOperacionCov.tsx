'use client';

import React from 'react';
import { formatBs, formatNum } from '@/lib/format';
import type { SystemParameters } from '@/types/database';
import {
  FIXED_COST_SUBCONCEPTS,
  computeOtherFixedMonthly,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';

interface SheetCostosOperacionCovProps {
  params: SystemParameters;
  fuelPrice: number;
  maintenanceMonthly: number;
}

export default function SheetCostosOperacionCov({
  params,
  fuelPrice,
  maintenanceMonthly,
}: SheetCostosOperacionCovProps) {
  const normalized = normalizeSystemParameters(params);
  const kmMes = (normalized.km_network_day / normalized.fleet_active) * normalized.operating_days_month;
  const paxMes = (normalized.demand_network_day / normalized.fleet_active) * normalized.operating_days_month;

  // A. Costos Variables
  const fuelMonthly =
    (kmMes / normalized.fuel_efficiency_km_l) *
    fuelPrice *
    (1 + normalized.idle_congestion_factor);
  const maintVarMonthly = maintenanceMonthly * normalized.maintenance_var_share;
  const subtotalA = fuelMonthly + maintVarMonthly;

  // B. Costos Fijos en Efectivo (subconceptos 100% configurables desde params)
  const maintFixedMonthly = maintenanceMonthly * normalized.maintenance_fixed_share;
  const driverSalary = normalized.driver_salary_bs;
  const laborCharges = driverSalary * normalized.labor_charges_factor;

  const fixedSubconceptRows = FIXED_COST_SUBCONCEPTS.map((def) => {
    const unitVal = normalized[def.key] ?? def.defaultValue;
    const monthlyVal = def.isPerOperatingDay ? unitVal * normalized.operating_days_month : unitVal;
    return {
      ...def,
      unitVal,
      monthlyVal,
    };
  });

  const adminTotal = computeOtherFixedMonthly(normalized);
  const subtotalB = maintFixedMonthly + driverSalary + laborCharges + adminTotal;
  const opexTotal = subtotalA + subtotalB;

  // C. Costos de Capital y Regulatorios (Depreciación + Reserva de Reposición separada + WACC)
  const depreciableBase =
    normalized.vehicle_replacement_value_bs - normalized.vehicle_residual_value_bs;
  const depreciation = depreciableBase / normalized.vehicle_useful_life_months;
  const replacementReserve = Math.max(0, normalized.replacement_reserve_monthly_bs ?? 0);
  const wacc = depreciableBase * (normalized.capital_return_rate_annual / 12);
  const subtotalC = depreciation + replacementReserve + wacc;

  // Costo Regulatorio Total
  const regulatoryTotal = opexTotal + subtotalC;
  const costPerKm = regulatoryTotal / kmMes;
  const techFareWeighted = regulatoryTotal / paxMes;
  const currentWeighted = 3.505;
  void currentWeighted;
  const techAdultFare = techFareWeighted * (4.5 / currentWeighted);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-[#D32F2F] border border-red-200 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E04438]"></span>
              Planilla Maestra Oficial — Hoja COSTOS_OPERACION_COV
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Estructura Integral de Costos de Operación Vehicular (COV)
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              Desglose configurable de Costos Variables, Fijos en Efectivo (con subconceptos auditables) y Costos de Capital incluyendo Depreciación y Reserva de Reposición separada.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 p-3 rounded-xl text-right">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Costo Regulatorio Total</div>
              <div className="text-2xl font-black text-[#1F2328] font-mono tabular-nums">
                Bs. {regulatoryTotal.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-slate-500">
                {formatBs(costPerKm, 4)} / km | Tarifa Adulto Eq:{' '}
                <strong className="text-[#D32F2F]">{formatBs(techAdultFare, 2)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards de Resumen COV */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 border-t-2 border-t-[#1F2328] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Subtotal Variables (A)</div>
          <div className="text-2xl font-black text-[#1F2328] mt-1 font-mono tabular-nums">
            Bs. {subtotalA.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {formatNum((subtotalA / regulatoryTotal) * 100, 2)}% del costo regulatorio total
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 border-t-2 border-t-[#E5A918] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Subtotal Fijos Efectivo (B)</div>
          <div className="text-2xl font-black text-amber-700 mt-1 font-mono tabular-nums">
            Bs. {subtotalB.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {formatNum((subtotalB / regulatoryTotal) * 100, 2)}% del costo regulatorio total
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 border-t-2 border-t-[#E04438] p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">OPEX Efectivo en Caja (A+B)</div>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono tabular-nums">
            Bs. {opexTotal.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            {formatNum((opexTotal / regulatoryTotal) * 100, 2)}% desembolsos operativos
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 border-t-2 border-t-emerald-600 p-4 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Costos de Capital (C)</div>
          <div className="text-2xl font-black text-emerald-700 mt-1 font-mono tabular-nums">
            Bs. {subtotalC.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Deprec. ({formatBs(depreciation, 2)}) + Res. ({formatBs(replacementReserve, 2)}) + WACC ({formatBs(wacc, 2)})
          </div>
        </div>
      </div>

      {/* Tabla Oficial de Estructura COV */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Planilla Oficial de Costos por Unidad / Mes (COV Configurable y Auditable)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="py-2.5 px-3">Grupo</th>
                <th className="py-2.5 px-3">Componente del Costo</th>
                <th className="py-2.5 px-3">Base / Periodicidad</th>
                <th className="py-2.5 px-3 text-right">Bs / Mes</th>
                <th className="py-2.5 px-3 text-right">Bs / Km</th>
                <th className="py-2.5 px-3 text-right">% OPEX</th>
                <th className="py-2.5 px-3 text-right">% Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {/* SECCIÓN A */}
              <tr className="bg-slate-100/80 font-bold text-slate-900">
                <td colSpan={3} className="py-2 px-3 uppercase text-[11px]">
                  A. Costos Variables (Directamente dependientes del kilometraje)
                </td>
                <td className="py-2 px-3 text-right font-mono">{formatBs(subtotalA, 2)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatBs(subtotalA / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatNum((subtotalA / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right font-mono">{formatNum((subtotalA / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Combustible</td>
                <td className="py-2 px-3 font-semibold text-slate-900">
                  Combustible (+{formatNum(normalized.idle_congestion_factor * 100, 0)}% factor congestión)
                </td>
                <td className="py-2 px-3 text-slate-500">
                  Rendimiento {formatNum(normalized.fuel_efficiency_km_l, 2)} km/l | {formatBs(fuelPrice, 2)}/l
                </td>
                <td className="py-2 px-3 text-right font-medium font-mono">{formatBs(fuelMonthly, 2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">{formatBs(fuelMonthly / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((fuelMonthly / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((fuelMonthly / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Mantenimiento</td>
                <td className="py-2 px-3 font-semibold text-slate-900">
                  Mantenimiento variable por km ({formatNum(normalized.maintenance_var_share * 100, 2)}%)
                </td>
                <td className="py-2 px-3 text-slate-500">Aceites, filtros, balatas, neumáticos</td>
                <td className="py-2 px-3 text-right font-medium font-mono">{formatBs(maintVarMonthly, 2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">{formatBs(maintVarMonthly / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((maintVarMonthly / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((maintVarMonthly / regulatoryTotal) * 100, 2)}%</td>
              </tr>

              {/* SECCIÓN B */}
              <tr className="bg-amber-50/70 font-bold text-amber-950">
                <td colSpan={3} className="py-2 px-3 uppercase text-[11px]">
                  B. Costos Fijos en Efectivo (Independientes del kilometraje)
                </td>
                <td className="py-2 px-3 text-right font-mono">{formatBs(subtotalB, 2)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatBs(subtotalB / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right font-mono">{formatNum((subtotalB / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right font-mono">{formatNum((subtotalB / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Mantenimiento</td>
                <td className="py-2 px-3 font-semibold text-slate-900">
                  Mantenimiento fijo en el tiempo ({formatNum(normalized.maintenance_fixed_share * 100, 2)}%)
                </td>
                <td className="py-2 px-3 text-slate-500">Preventivo y correctivo periódico</td>
                <td className="py-2 px-3 text-right font-medium font-mono">{formatBs(maintFixedMonthly, 2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">{formatBs(maintFixedMonthly / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((maintFixedMonthly / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((maintFixedMonthly / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Personal</td>
                <td className="py-2 px-3 font-semibold text-slate-900">Remuneración Conductor Profesional</td>
                <td className="py-2 px-3 text-slate-500">1 chofer profesional por unidad</td>
                <td className="py-2 px-3 text-right font-medium font-mono">{formatBs(driverSalary, 2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">{formatBs(driverSalary / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((driverSalary / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((driverSalary / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Personal</td>
                <td className="py-2 px-3 font-semibold text-slate-900">Cargas Sociales y Provisión Aguinaldo</td>
                <td className="py-2 px-3 text-slate-500">
                  {formatNum(normalized.labor_charges_factor * 100, 2)}% sobre salario mensual
                </td>
                <td className="py-2 px-3 text-right font-medium font-mono">{formatBs(laborCharges, 2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">{formatBs(laborCharges / kmMes, 4)}</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((laborCharges / opexTotal) * 100, 2)}%</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{formatNum((laborCharges / regulatoryTotal) * 100, 2)}%</td>
              </tr>

              {/* Subconceptos configurables de gastos administrativos, seguros y tasas */}
              <tr className="bg-amber-50/30 font-semibold text-amber-900">
                <td colSpan={3} className="py-1.5 px-3 text-[11px]">
                  Subtotal Gastos Administrativos, Seguros y Tasas (desglose configurable)
                </td>
                <td className="py-1.5 px-3 text-right font-mono">{formatBs(adminTotal, 2)}</td>
                <td className="py-1.5 px-3 text-right font-mono">{formatBs(adminTotal / kmMes, 4)}</td>
                <td className="py-1.5 px-3 text-right font-mono">{formatNum((adminTotal / opexTotal) * 100, 2)}%</td>
                <td className="py-1.5 px-3 text-right font-mono">{formatNum((adminTotal / regulatoryTotal) * 100, 2)}%</td>
              </tr>
              {fixedSubconceptRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 pl-6 text-slate-400">Admin.</td>
                  <td className="py-1.5 px-3 text-slate-800">{row.label}</td>
                  <td className="py-1.5 px-3 text-slate-500">
                    {row.periodicityLabel} ({formatNum(row.unitVal, 2)} {row.unitLabel})
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-slate-700">
                    {formatBs(row.monthlyVal, 2)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-slate-400">
                    {formatBs(row.monthlyVal / kmMes, 4)}
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-slate-500">
                    {formatNum((row.monthlyVal / opexTotal) * 100, 2)}%
                  </td>
                  <td className="py-1.5 px-3 text-right font-mono text-slate-500">
                    {formatNum((row.monthlyVal / regulatoryTotal) * 100, 2)}%
                  </td>
                </tr>
              ))}

              {/* OPEX EFECTIVO TOTAL */}
              <tr className="bg-slate-100 font-black text-slate-950 border-t border-b border-slate-300">
                <td colSpan={3} className="py-2.5 px-3 uppercase text-xs">
                  TOTAL OPEX EFECTIVO EN CAJA (A + B)
                </td>
                <td className="py-2.5 px-3 text-right text-sm font-mono">Bs. {opexTotal.toFixed(2)}</td>
                <td className="py-2.5 px-3 text-right font-mono">Bs. {(opexTotal / kmMes).toFixed(4)}</td>
                <td className="py-2.5 px-3 text-right font-mono">100.0%</td>
                <td className="py-2.5 px-3 text-right font-mono">{((opexTotal / regulatoryTotal) * 100).toFixed(1)}%</td>
              </tr>

              {/* SECCIÓN C */}
              <tr className="bg-emerald-50/60 font-bold text-emerald-950">
                <td colSpan={3} className="py-2 px-3 uppercase text-[11px]">
                  C. Costos de Capital y Regulatorios (Amortización, Reposición y Retorno)
                </td>
                <td className="py-2 px-3 text-right font-mono">Bs. {subtotalC.toFixed(2)}</td>
                <td className="py-2 px-3 text-right font-mono">Bs. {(subtotalC / kmMes).toFixed(4)}</td>
                <td className="py-2 px-3 text-right">—</td>
                <td className="py-2 px-3 text-right font-mono">{((subtotalC / regulatoryTotal) * 100).toFixed(1)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Capital</td>
                <td className="py-2 px-3 font-semibold text-slate-900">Depreciación Lineal del Activo</td>
                <td className="py-2 px-3 text-slate-500">
                  Bs. {normalized.vehicle_replacement_value_bs.toLocaleString('es-BO')} en {normalized.vehicle_useful_life_months} meses
                </td>
                <td className="py-2 px-3 text-right font-medium font-mono">Bs. {depreciation.toFixed(2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">Bs. {(depreciation / kmMes).toFixed(4)}</td>
                <td className="py-2 px-3 text-right text-slate-600">—</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{((depreciation / regulatoryTotal) * 100).toFixed(1)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Capital</td>
                <td className="py-2 px-3 font-semibold text-slate-900">Reserva o Provisión para Reposición</td>
                <td className="py-2 px-3 text-slate-500">
                  Componente separado configurable (base 0 para conservar calibración)
                </td>
                <td className="py-2 px-3 text-right font-medium font-mono">Bs. {replacementReserve.toFixed(2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">Bs. {(replacementReserve / kmMes).toFixed(4)}</td>
                <td className="py-2 px-3 text-right text-slate-600">—</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{((replacementReserve / regulatoryTotal) * 100).toFixed(1)}%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">Capital</td>
                <td className="py-2 px-3 font-semibold text-slate-900">Retorno Justo al Capital Invertido</td>
                <td className="py-2 px-3 text-slate-500">
                  Tasa regulatoria {(normalized.capital_return_rate_annual * 100).toFixed(1)}% anual (WACC)
                </td>
                <td className="py-2 px-3 text-right font-medium font-mono">Bs. {wacc.toFixed(2)}</td>
                <td className="py-2 px-3 text-right text-slate-500 font-mono">Bs. {(wacc / kmMes).toFixed(4)}</td>
                <td className="py-2 px-3 text-right text-slate-600">—</td>
                <td className="py-2 px-3 text-right text-slate-600 font-mono">{((wacc / regulatoryTotal) * 100).toFixed(1)}%</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="bg-[#1F2328] text-white font-black border-t-2 border-[#E04438]">
                <td colSpan={3} className="py-3 px-3 uppercase text-xs tracking-wider">
                  COSTO ECONÓMICO REGULATORIO TOTAL (A + B + C):
                </td>
                <td className="py-3 px-3 text-right text-sm text-emerald-300 font-mono">
                  Bs. {regulatoryTotal.toFixed(2)}
                </td>
                <td className="py-3 px-3 text-right text-xs text-slate-300 font-mono">
                  Bs. {costPerKm.toFixed(4)} / km
                </td>
                <td className="py-3 px-3 text-right text-xs text-slate-300">—</td>
                <td className="py-3 px-3 text-right text-xs text-emerald-300 font-mono">100.0%</td>
              </tr>
              <tr className="bg-[#14171C] text-slate-100 font-bold text-xs border-t border-slate-800">
                <td colSpan={3} className="py-2 px-3">
                  TARIFA TÉCNICA EQUIVALENTE DE EQUILIBRIO:
                </td>
                <td colSpan={2} className="py-2 px-3 text-emerald-300 font-mono">
                  Ponderada: Bs. {techFareWeighted.toFixed(4)} / pax
                </td>
                <td colSpan={2} className="py-2 px-3 text-right text-[#E5A918] font-black text-sm font-mono">
                  Tarifa Adulto Técnica: Bs. {techAdultFare.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { formatBs, formatNum } from '@/lib/format';
import type { SystemParameters } from '@/types/database';
import {
  FIXED_COST_SUBCONCEPTS,
  getDataSourceDisplay,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';
import { PARAMETER_RANGES, type EditableParameterField } from '@/lib/validations/parameters';

interface SheetSupuestosParametrosProps {
  params: SystemParameters;
}

export default function SheetSupuestosParametros({ params }: SheetSupuestosParametrosProps) {
  const normalized = normalizeSystemParameters(params);
  const kmMes = (normalized.km_network_day / normalized.fleet_active) * normalized.operating_days_month;
  const paxMes = (normalized.demand_network_day / normalized.fleet_active) * normalized.operating_days_month;
  const kmDiaUnidad = normalized.km_network_day / normalized.fleet_active;
  const paxDiaUnidad = normalized.demand_network_day / normalized.fleet_active;
  const ipk = normalized.demand_network_day / normalized.km_network_day;

  const provenanceFields: Array<{ key: EditableParameterField; value: number }> = [
    { key: 'fuel_price_bs_l', value: normalized.fuel_price_bs_l },
    { key: 'fuel_efficiency_km_l', value: normalized.fuel_efficiency_km_l },
    { key: 'maintenance_monthly_bs', value: normalized.maintenance_monthly_bs },
    { key: 'driver_salary_bs', value: normalized.driver_salary_bs },
    { key: 'fleet_active', value: normalized.fleet_active },
    { key: 'turns_day', value: normalized.turns_day },
    { key: 'operating_days_month', value: normalized.operating_days_month },
    { key: 'demand_network_day', value: normalized.demand_network_day },
    { key: 'km_network_day', value: normalized.km_network_day },
    ...FIXED_COST_SUBCONCEPTS.map((sub) => ({
      key: sub.key as EditableParameterField,
      value: normalized[sub.key] ?? sub.defaultValue,
    })),
    {
      key: 'replacement_reserve_monthly_bs',
      value: normalized.replacement_reserve_monthly_bs ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Encabezado Institucional */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              Planilla Maestra Oficial — Hoja SUPUESTOS_PARAMETROS
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Parámetros Operativos, Productividad de Red y Supuestos Macroeconómicos
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              Variables estructurales del sistema urbano de transporte masivo de Sucre. Base oficial para el cálculo de costos de operación vehicular (COV) y equilibrio financiero.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-3 rounded-xl">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">IPK de Red</div>
              <div className="text-xl font-black text-blue-700 font-mono">{formatNum(ipk, 4)} pax/km</div>
              <div className="text-[10px] text-slate-500">265.569 pax / 82.475 km</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sección 1: Escenarios Operativos de Red */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            1. Escenarios Operativos de Red (Referencia Técnica del Estudio)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="py-2.5 px-3 w-10 text-center">ID</th>
                <th className="py-2.5 px-3">Escenario Operativo</th>
                <th className="py-2.5 px-3 text-center">Flota Activa</th>
                <th className="py-2.5 px-3 text-right">km Red / Día</th>
                <th className="py-2.5 px-3 text-right">Pasajeros / Día</th>
                <th className="py-2.5 px-3 text-center">Días / Mes</th>
                <th className="py-2.5 px-3 text-center">Vueltas / Día</th>
                <th className="py-2.5 px-3">Uso Metodológico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr className="bg-emerald-50/40 font-semibold">
                <td className="py-2.5 px-3 text-center text-emerald-800 font-black">1</td>
                <td className="py-2.5 px-3 text-emerald-950 font-bold">
                  Base observada del estudio (Oficial)
                  <span className="ml-2 inline-block px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800">ACTIVO</span>
                </td>
                <td className="py-2.5 px-3 text-center font-black text-slate-900">987 micros</td>
                <td className="py-2.5 px-3 text-right font-bold">82.475 km</td>
                <td className="py-2.5 px-3 text-right font-bold">265.569 pax</td>
                <td className="py-2.5 px-3 text-center">26</td>
                <td className="py-2.5 px-3 text-center">3,0</td>
                <td className="py-2.5 px-3 text-emerald-900 text-[11px]">Referencia primaria auditada para concertación GAM Sucre</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-3 text-center text-slate-400">2</td>
                <td className="py-2.5 px-3">Calibración 32 rutas previa</td>
                <td className="py-2.5 px-3 text-center text-slate-600">874 micros</td>
                <td className="py-2.5 px-3 text-right text-slate-600">84.783 km</td>
                <td className="py-2.5 px-3 text-right text-slate-600">273.000 pax</td>
                <td className="py-2.5 px-3 text-center text-slate-600">26</td>
                <td className="py-2.5 px-3 text-center text-slate-600">3,5</td>
                <td className="py-2.5 px-3 text-slate-500 text-[11px]">Comparabilidad histórica con versión previa de consultoría</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2.5 px-3 text-center text-slate-400">3</td>
                <td className="py-2.5 px-3">Eficiencia operacional optimizada</td>
                <td className="py-2.5 px-3 text-center text-slate-600">800 micros</td>
                <td className="py-2.5 px-3 text-right text-slate-600">85.317 km</td>
                <td className="py-2.5 px-3 text-right text-slate-600">265.569 pax</td>
                <td className="py-2.5 px-3 text-center text-slate-600">26</td>
                <td className="py-2.5 px-3 text-center text-slate-600">3,85</td>
                <td className="py-2.5 px-3 text-slate-500 text-[11px]">Escenario de optimización y reorganización de frecuencias</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Sección 2: Productividad de Red y Sección 3: Parámetros Económicos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bloque 2: Productividad de Red */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              2. Parámetros Activos y Productividad de Red
            </h3>
          </div>
          <div className="p-4 space-y-2.5 text-xs text-slate-700">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Flota activa en operación comercial:</span>
              <span className="font-bold text-slate-900">{params.fleet_active} microbuses</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Producción de red auditada (GPS satelital):</span>
              <span className="font-bold text-slate-900">{params.km_network_day.toLocaleString('es-BO')} km/día</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Demanda diaria total de pasajeros:</span>
              <span className="font-bold text-slate-900">{params.demand_network_day.toLocaleString('es-BO')} pax/día</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Días de operación comercial al mes:</span>
              <span className="font-bold text-slate-900">{params.operating_days_month} días / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Vueltas medias por día por unidad:</span>
              <span className="font-bold text-slate-900">{formatNum(normalized.turns_day, 2)} vueltas / día</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Kilometraje medio por microbús / día:</span>
              <span className="font-bold text-blue-700">{formatNum(kmDiaUnidad, 2)} km / día</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Kilometraje mensual por microbús:</span>
              <span className="font-bold text-blue-800">{formatNum(kmMes, 2)} km / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Pasajeros medios transportados por unidad / día:</span>
              <span className="font-bold text-slate-900">{formatNum(paxDiaUnidad, 2)} pax / día</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Pasajeros mensuales transportados por unidad:</span>
              <span className="font-bold text-slate-900">{formatNum(paxMes, 2)} pax / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 bg-blue-50/50 px-2 rounded-lg">
              <span className="font-bold text-blue-900">Índice de Pasajeros por Kilómetro (IPK):</span>
              <span className="font-black text-blue-950 text-sm">{formatNum(ipk, 4)} pax / km</span>
            </div>
          </div>
        </div>

        {/* Bloque 3: Parámetros Económicos de la Unidad */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              3. Parámetros Económicos del Microbús (Nissan Civilian)
            </h3>
          </div>
          <div className="p-4 space-y-2.5 text-xs text-slate-700">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Salario mensual conductor profesional:</span>
              <span className="font-bold text-slate-900">{formatBs(normalized.driver_salary_bs, 2)} / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Cargas sociales y aguinaldo (8,33%):</span>
              <span className="font-bold text-slate-900">{formatBs(normalized.driver_salary_bs * normalized.labor_charges_factor, 2)} / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Precio regulado del Diésel:</span>
              <span className="font-bold text-amber-700">{formatBs(normalized.fuel_price_bs_l, 2)} / litro</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Rendimiento Diésel base:</span>
              <span className="font-bold text-slate-900">{formatNum(normalized.fuel_efficiency_km_l, 2)} km / litro</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Factor sobrecosto ralentí / congestión (+15%):</span>
              <span className="font-bold text-slate-900">{formatNum(normalized.idle_congestion_factor * 100, 0)}% adicional</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Mantenimiento mensual auditado v2:</span>
              <span className="font-bold text-emerald-700">{formatBs(normalized.maintenance_monthly_bs, 2)} / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Valor de reposición vehicular a nuevo:</span>
              <span className="font-bold text-slate-900">{formatBs(normalized.vehicle_replacement_value_bs, 2)}</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Vida útil regulatoria:</span>
              <span className="font-bold text-slate-900">{normalized.vehicle_useful_life_months} meses (10 años)</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="font-medium text-slate-600">Depreciación lineal mensual:</span>
              <span className="font-bold text-slate-900">{formatBs(normalized.vehicle_replacement_value_bs / normalized.vehicle_useful_life_months, 2)} / mes</span>
            </div>
            <div className="flex justify-between items-center py-1.5 bg-purple-50/50 px-2 rounded-lg">
              <span className="font-bold text-purple-900">Retorno Justo al Capital (WACC 11% anual):</span>
              <span className="font-black text-purple-950 text-sm">
                {formatBs((normalized.vehicle_replacement_value_bs * normalized.capital_return_rate_annual) / 12, 2)} / mes
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sección 4: Procedencia y Trazabilidad de Datos (SICOES Módulos 2 y 5) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap justify-between items-center gap-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            4. Procedencia, Fecha y Responsable de Cada Parámetro
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
            Registro documental SICOES CM-291/26
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="py-2.5 px-3">Parámetro</th>
                <th className="py-2.5 px-3 text-right">Valor</th>
                <th className="py-2.5 px-3">Unidad</th>
                <th className="py-2.5 px-3">Fuente de Información</th>
                <th className="py-2.5 px-3">Fecha</th>
                <th className="py-2.5 px-3">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {provenanceFields.map((item) => {
                const spec = PARAMETER_RANGES[item.key];
                const src = getDataSourceDisplay(normalized, item.key);
                return (
                  <tr key={item.key} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-semibold text-slate-900">{spec.label}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold">
                      {formatNum(item.value, item.value % 1 !== 0 ? 2 : 0)}
                    </td>
                    <td className="py-2 px-3 text-slate-500">{spec.unit}</td>
                    <td className="py-2 px-3 text-slate-700">{src.source_name}</td>
                    <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">{src.source_date}</td>
                    <td className="py-2 px-3 text-slate-700">{src.source_responsible}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

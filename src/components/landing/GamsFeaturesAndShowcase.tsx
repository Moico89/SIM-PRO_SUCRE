'use client';

import React, { useState } from 'react';
import {
  CONCERTATION_ACTORS,
  COV_COST_BREAKDOWN,
  DIESEL_SENSITIVITY_POINTS,
  GAMS_BASELINE_METRICS,
} from './gamsData';

interface GamsFeaturesAndShowcaseProps {
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

function formatBs(value: number, decimals = 2): string {
  return value.toLocaleString('es-BO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function GamsFeaturesAndShowcase({
  onOpenLogin,
  onOpenSimulator,
}: GamsFeaturesAndShowcaseProps) {
  const [selectedDieselIdx, setSelectedDieselIdx] = useState<number>(0);
  const activePoint = DIESEL_SENSITIVITY_POINTS[selectedDieselIdx] || DIESEL_SENSITIVITY_POINTS[0];

  return (
    <>
      {/* ========================================================================= */}
      {/* SHOWCASE CONSOLA DE FISCALIZACIÓN GAMS                                    */}
      {/* ========================================================================= */}
      <section
        id="consola"
        className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        data-purpose="dashboard-showcase"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Panel Izquierdo: Ventana de Consola de Fiscalización */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
              {/* Barra Superior Ventana */}
              <div className="bg-[#1F2328] px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E04438]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E5A918]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B8BCC0]" />
                  </div>
                  <span className="text-xs font-semibold text-white tracking-wide">
                    Tarify OS — Consola de Fiscalización GAMS
                  </span>
                </div>
                <span className="text-[11px] font-mono bg-[#14171C] text-[#E5A918] px-2.5 py-0.5 rounded border border-white/10">
                  Sucre · 987 Uds
                </span>
              </div>

              {/* Fila de KPIs Oficiales Calibrados */}
              <div className="p-5 bg-slate-50 border-b border-slate-200">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-semibold uppercase text-slate-500">
                      Costo Reg. / Mes
                    </span>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-[#181B20] mt-1">
                      Bs. 18.761,03
                    </div>
                    <span className="text-[10px] text-[#D32F2F] font-semibold">
                      OPEX + CAPEX 11%
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-semibold uppercase text-slate-500">
                      Tarifa Ponderada
                    </span>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-[#D32F2F] mt-1">
                      Bs. {formatBs(GAMS_BASELINE_METRICS.weightedTechnicalFareBs, 4)}
                    </div>
                    <span className="text-[10px] text-slate-600 font-semibold">
                      Base 6 categorías
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-semibold uppercase text-slate-500">
                      Adulto Técnica
                    </span>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-[#181B20] mt-1">
                      Bs. {formatBs(GAMS_BASELINE_METRICS.adultTechnicalFareBs)}
                    </div>
                    <span className="text-[10px] text-amber-700 font-semibold">
                      Diésel Bs. 17,95/l
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-semibold uppercase text-slate-500">
                      Mantenimiento v2
                    </span>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-[#181B20] mt-1">
                      Bs. 2.840,17
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold">
                      52 ítems auditados
                    </span>
                  </div>
                </div>
              </div>

              {/* Cuerpo Principal: Estructura COV + Curva de Sensibilidad Diésel */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Desglose Estructura COV */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-white">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#181B20]">
                        Estructura COV Mensual / Unidad
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">Bs. / Mes</span>
                    </div>

                    <div className="space-y-3">
                      {COV_COST_BREAKDOWN.map((item) => (
                        <div key={item.id}>
                          <div className="flex items-baseline justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-800">{item.label}</span>
                            <span className={`font-mono font-bold ${item.badgeTextClass}`}>
                              Bs. {formatBs(item.monthlyBs)} ({formatBs(item.sharePct, 1)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${item.barColorClass}`}
                              style={{ width: `${Math.min(100, item.sharePct * 2)}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{item.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Curva de Sensibilidad Diésel SVG Interactiva */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-white flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#181B20]">
                          Curva de Sensibilidad Diésel
                        </h3>
                        <span className="text-[10px] font-mono font-bold text-[#D32F2F]">
                          Bs. 17,95 → Bs. 20,57/l
                        </span>
                      </div>

                      {/* Selector de punto de sensibilidad */}
                      <div className="grid grid-cols-3 gap-1.5 mb-3">
                        {DIESEL_SENSITIVITY_POINTS.map((pt, idx) => {
                          const isSelected = idx === selectedDieselIdx;
                          return (
                            <button
                              key={pt.dieselPriceBs}
                              type="button"
                              onClick={() => setSelectedDieselIdx(idx)}
                              className={`py-1.5 px-2 rounded-lg text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#1F2328] text-[#E5A918] border-[#1F2328]'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              Bs. {formatBs(pt.dieselPriceBs)}/l
                            </button>
                          );
                        })}
                      </div>

                      {/* Gráfico Vectorial SVG Curva de Sensibilidad */}
                      <div className="relative h-32 bg-slate-50 rounded-lg border border-slate-200/80 p-3">
                        <svg
                          className="w-full h-full overflow-visible"
                          viewBox="0 0 240 90"
                          preserveAspectRatio="none"
                          aria-label="Curva de sensibilidad tarifa técnica adulto respecto al precio del diésel"
                        >
                          <defs>
                            <linearGradient id="gamsCurveFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#E04438" stopOpacity="0.24" />
                              <stop offset="100%" stopColor="#E04438" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>
                          {/* Líneas guía horizontales */}
                          <line x1="12" y1="20" x2="228" y2="20" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
                          <line x1="12" y1="48" x2="228" y2="48" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
                          <line x1="12" y1="76" x2="228" y2="76" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />

                          {/* Área bajo la curva */}
                          <path
                            d="M 20 68 Q 120 46 220 20 L 220 82 L 20 82 Z"
                            fill="url(#gamsCurveFill)"
                          />
                          {/* Línea de tendencia */}
                          <path
                            d="M 20 68 Q 120 46 220 20"
                            fill="none"
                            stroke="#D32F2F"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />

                          {/* Puntos interactivos */}
                          {[
                            { x: 20, y: 68, idx: 0 },
                            { x: 120, y: 45, idx: 1 },
                            { x: 220, y: 20, idx: 2 },
                          ].map((node) => {
                            const active = node.idx === selectedDieselIdx;
                            return (
                              <g key={node.idx}>
                                {active && (
                                  <circle cx={node.x} cy={node.y} r="9" fill="#E5A918" fillOpacity="0.3" />
                                )}
                                <circle
                                  cx={node.x}
                                  cy={node.y}
                                  r={active ? 5.5 : 4}
                                  fill={active ? '#E5A918' : '#1F2328'}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>

                    {/* Resumen Punto Seleccionado */}
                    <div className="mt-3 rounded-lg bg-[#1F2328] text-white p-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-[#E5A918] uppercase font-bold">
                          {activePoint.label} ({activePoint.deltaAdultPct})
                        </div>
                        <div className="text-xs font-mono text-slate-300 mt-0.5">
                          COV: Bs. {formatBs(activePoint.regulatoryCostBs)}/mes
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Adulto Técnica</div>
                        <div className="text-base font-extrabold font-mono text-white">
                          Bs. {formatBs(activePoint.adultTechnicalFareBs)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabla Compacta de Escenarios Oficiales Sucre */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#181B20]">
                      Matriz Comparativa de Tarifas Sucre (265.569 pax/día)
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      IPK: 3,22 pax/km
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 text-[10px] uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-4 font-bold">Escenario</th>
                          <th className="py-2 px-4 font-bold">Adulto</th>
                          <th className="py-2 px-4 font-bold">Ponderada</th>
                          <th className="py-2 px-4 font-bold">Cobertura</th>
                          <th className="py-2 px-4 font-bold">Dictamen</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        <tr>
                          <td className="py-2 px-4 font-bold text-[#181B20]">Tarifa Técnica COV</td>
                          <td className="py-2 px-4 font-mono">Bs. 3,44</td>
                          <td className="py-2 px-4 font-mono">Bs. 2,6818</td>
                          <td className="py-2 px-4 font-mono font-bold text-amber-700">100,0%</td>
                          <td className="py-2 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Equilibrio Exacto
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-4 font-bold text-[#181B20]">Social 2 (Recomendado)</td>
                          <td className="py-2 px-4 font-mono">Bs. 3,50</td>
                          <td className="py-2 px-4 font-mono">Bs. 2,7900</td>
                          <td className="py-2 px-4 font-mono font-bold text-emerald-700">104,0%</td>
                          <td className="py-2 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Óptimo Social
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 px-4 font-bold text-[#181B20]">Social 1 (Concertación)</td>
                          <td className="py-2 px-4 font-mono">Bs. 3,80</td>
                          <td className="py-2 px-4 font-mono">Bs. 2,9600</td>
                          <td className="py-2 px-4 font-mono font-bold text-slate-700">110,4%</td>
                          <td className="py-2 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                              Renovación Flota
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel Derecho: Narrativa de Fiscalización Municipal */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-extrabold text-[#D32F2F] uppercase tracking-widest">
                Fiscalización Basada en Evidencia
              </span>
              <h2 className="text-3xl font-extrabold text-[#181B20] tracking-tight mt-1.5 mb-3">
                Del Cálculo Aislado a la Gobernanza Auditada
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tarify OS reemplaza hojas de cálculo dispersas por un motor econométrico único y verificable,
                permitiendo a la Comisión Tarifaria de Sucre auditar cada boliviano del costo por kilómetro.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#D32F2F] text-white flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  1
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Canasta de Insumos Homologada
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Combustible Diésel (Bs. 8.154,14), planilla laboral (Bs. 3.575,00) y mantenimiento
                    de 52 ítems Nissan Civilian (Bs. 2.840,17) integrados en tiempo real.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#E5A918] text-[#181B20] flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  2
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Pruebas de Estrés Diésel y Demanda
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Evalúa de inmediato el impacto sobre la tarifa técnica ante oscilaciones del combustible
                    entre Bs. 17,95/l y Bs. 20,57/l sin comprometer el servicio.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#1F2328] text-white flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  3
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Respaldo Normativo Multi-Categoría
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Equilibra los 6 segmentos tarifarios (Adulto, Adulto Mayor, Universitario, Colegial,
                    Escolar y Discapacidad) preservando la tarifa ponderada de Bs. 2,6818.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F2328] hover:bg-[#D32F2F] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Abrir Simulador Completo
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-xs font-bold text-[#D32F2F] hover:text-[#181B20] transition-colors cursor-pointer"
              >
                Autenticarse con credencial institucional →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MÓDULOS DE GOBERNANZA & ACTORES DE LA MESA DE CONCERTACIÓN                */}
      {/* ========================================================================= */}
      <section
        id="modulos"
        className="py-20 bg-slate-100/80 border-y border-slate-200"
        data-purpose="institutional-benefits"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#D32F2F]">
              Arquitectura de Gobernanza
            </span>
            <h2 className="text-3xl font-extrabold text-[#181B20] tracking-tight mt-1">
              Módulos de Decisión y Actores de Concertación
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Diseñado para sostener la Mesa Técnica Tarifaria de Sucre con transparencia matemática entre autoridades, operadores y control social.
            </p>
          </div>

          {/* 4 Pilares de Módulos */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-[#D32F2F] text-white flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <h3 className="text-base font-extrabold text-[#181B20] mb-2">Transparencia Total</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cada fórmula del costo regulatorio (Bs. 18.761,03/mes) queda expuesta para auditoría técnica y control ciudadano.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-[#E5A918] text-[#181B20] flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </div>
              <h3 className="text-base font-extrabold text-[#181B20] mb-2">Sostenibilidad de Flota</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Incluye depreciación de Bs. 1.653,00 y retorno WACC 11% (Bs. 1.818,30) para asegurar la reposición de unidades.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-[#1F2328] text-white flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <h3 className="text-base font-extrabold text-[#181B20] mb-2">Equidad Social</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Protege tarifas diferenciadas para escolares, colegiales, universitarios, adultos mayores y personas con discapacidad.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <h3 className="text-base font-extrabold text-[#181B20] mb-2">Análisis de 32 Rutas</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Evaluación de rentabilidad por corredor sobre 82.475 km diarios y 265.569 viajes efectivos en el área urbana.
              </p>
            </div>
          </div>

          {/* Actores de la Mesa de Concertación */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#D32F2F]">
                  Mesa Tripartita Sucre
                </span>
                <h3 className="text-xl font-extrabold text-[#181B20] mt-0.5">
                  Actores de la Mesa de Concertación Tarifaria
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                Gestión Municipal 2026-2031
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
              {CONCERTATION_ACTORS.map((actor) => (
                <div
                  key={actor.code}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-xs tracking-tight shrink-0 ${actor.accentBgClass}`}
                    >
                      {actor.code}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#181B20] truncate">
                        {actor.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{actor.division}</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{actor.roleDescription}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

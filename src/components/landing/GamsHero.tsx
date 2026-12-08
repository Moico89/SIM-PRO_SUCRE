'use client';

import React, { useState } from 'react';
import {
  GAMS_BASELINE_METRICS,
  HERO_SCENARIOS,
  type HeroScenarioId,
} from './gamsData';

interface GamsHeroProps {
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

function formatBs(value: number, decimals = 2): string {
  return value.toLocaleString('es-BO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function GamsHero({ onOpenLogin, onOpenSimulator }: GamsHeroProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState<HeroScenarioId>('tecnica');

  const activeScenario =
    HERO_SCENARIOS.find((s) => s.id === selectedScenarioId) || HERO_SCENARIOS[0];

  const coverageBarWidth = Math.min(100, Math.round((activeScenario.regulatoryCoveragePct / 135) * 100));

  return (
    <>
      {/* ========================================================================= */}
      {/* HERO INMERSIVO GRAFITO URBANO GAM SUCRE                                   */}
      {/* ========================================================================= */}
      <section
        id="inicio"
        className="relative bg-[#14171C] gams-hero-glow text-white pt-12 pb-24 lg:pt-16 lg:pb-32 overflow-hidden"
      >
        {/* Cuadrícula técnica de fondo */}
        <div className="absolute inset-0 isometric-grid opacity-30 pointer-events-none" />

        {/* Halos lumínicos sutiles GAMS (Carmesí + Dorado) */}
        <div className="absolute -top-20 right-1/4 w-[520px] h-[320px] bg-[#E04438]/15 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[440px] h-[260px] bg-[#E5A918]/12 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Columna Izquierda: Narrativa Institucional */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#1F2328]/95 border border-[#E5A918]/35 text-[#E5A918] text-[11px] font-bold uppercase tracking-wider shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#E04438] animate-pulse" />
                GAMS · Secretaría Municipal de Movilidad Urbana · R.M. 048/2026
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white leading-[1.15] tracking-tight">
                Tarify OS —{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E5A918] via-amber-300 to-[#E04438]">
                  Gobernanza Tarifaria Municipal de Sucre
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Plataforma econométrica oficial para la auditoría del Costo de Operación Vehicular (COV),
                balance financiero de las <strong className="text-white font-semibold">987 unidades</strong> en{' '}
                <strong className="text-white font-semibold">32 rutas urbanas</strong> y concertación
                transparente con base Diésel semilla{' '}
                <strong className="text-[#E5A918] font-mono">Bs. 17,95/l</strong>.
              </p>

              {/* Cifras Rápidas Calibradas */}
              <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto lg:mx-0 pt-1">
                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 px-3 py-2.5 text-left">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Adulto Técnica
                  </div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-[#E5A918] mt-0.5">
                    Bs. 3,44
                  </div>
                </div>
                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 px-3 py-2.5 text-left">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Ponderada COV
                  </div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-white mt-0.5">
                    Bs. 2,6818
                  </div>
                </div>
                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 px-3 py-2.5 text-left">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Demanda Diaria
                  </div>
                  <div className="text-base sm:text-lg font-extrabold font-mono text-[#E04438] mt-0.5">
                    265.569
                  </div>
                </div>
              </div>

              {/* Botones CTA */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3.5 justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="w-full sm:w-auto inline-flex justify-center items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#D32F2F] to-[#E04438] hover:from-[#B71C1C] hover:to-[#D32F2F] text-white font-bold text-sm shadow-lg shadow-red-950/50 hover:scale-[1.02] transition-all cursor-pointer"
                >
                  Ingresar al Simulador COV
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M14 5l7 7m0 0l-7 7m7-7H3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.4"
                    />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="w-full sm:w-auto inline-flex justify-center items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1F2328] hover:bg-[#282D34] border border-slate-600/80 hover:border-[#E5A918]/60 text-slate-100 text-sm font-semibold transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4 text-[#E5A918]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                  Sala de Concertación RBAC
                </button>
              </div>
            </div>

            {/* Columna Derecha: Consola COV Interactiva en Vivo */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#1B1F26]/95 border border-white/12 p-5 shadow-2xl backdrop-blur-md">
                {/* Barra superior ventana */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E04438]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E5A918]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B8BCC0]" />
                    <span className="text-[11px] font-mono text-slate-300 ml-1.5">
                      CONSOLA-COV-SUCRE v3.3
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#E5A918] bg-[#14171C] px-2.5 py-1 rounded border border-[#E5A918]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Diésel Bs. 17,95/l
                  </div>
                </div>

                {/* Selector Interactivo de Escenario */}
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Selector de Escenario Tarifario en Vivo
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#E5A918]">
                      {activeScenario.badge}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="tablist" aria-label="Escenarios tarifarios">
                    {HERO_SCENARIOS.map((scenario) => {
                      const isSelected = scenario.id === activeScenario.id;
                      return (
                        <button
                          key={scenario.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setSelectedScenarioId(scenario.id)}
                          className={`px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer border text-center ${
                            isSelected
                              ? 'bg-[#E04438] border-[#E04438] text-white shadow-md shadow-red-950/50'
                              : 'bg-[#14171C] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {scenario.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Métricas Dinámicas del Escenario Seleccionado */}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-[#14171C] rounded-xl p-3.5 border border-white/10">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      Tarifa Adulto
                    </div>
                    <div className={`text-xl font-extrabold font-mono mt-1 ${activeScenario.accentClass}`}>
                      Bs. {formatBs(activeScenario.adultFareBs)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                      Pond. Bs. {formatBs(activeScenario.weightedFareBs, 4)}
                    </div>
                  </div>

                  <div className="bg-[#14171C] rounded-xl p-3.5 border border-white/10">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      Cobertura COV
                    </div>
                    <div className="text-xl font-extrabold font-mono text-white mt-1">
                      {formatBs(activeScenario.regulatoryCoveragePct, 1)}%
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${activeScenario.barColorClass}`}
                        style={{ width: `${coverageBarWidth}%` }}
                      />
                    </div>
                  </div>

                  <div className="col-span-2 sm:col-span-1 bg-[#14171C] rounded-xl p-3.5 border border-white/10">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      Flujo Propietario
                    </div>
                    <div className="text-xl font-extrabold font-mono text-emerald-400 mt-1">
                      Bs. {formatBs(activeScenario.ownerCashflowBs)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Libre mes / unidad
                    </div>
                  </div>
                </div>

                {/* Animación Suave de Corredor Urbano de Microbuses SVG (Cero Emojis) */}
                <div className="mt-4 rounded-xl bg-[#14171C] border border-white/10 p-3.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 mb-2">
                    <span className="uppercase tracking-wider text-slate-400 font-semibold">
                      Telemetría Corredores Sucre · 32 Rutas
                    </span>
                    <span className="text-[#E5A918]">
                      IPK {formatBs(GAMS_BASELINE_METRICS.ipkSystem)} pax/km · 82.475 km/día
                    </span>
                  </div>

                  <div className="relative h-14 rounded-lg bg-[#1C2129] border border-white/10 overflow-hidden">
                    {/* Calzada SVG */}
                    <svg
                      className="absolute inset-0 w-full h-full"
                      viewBox="0 0 320 56"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <line x1="0" y1="28" x2="320" y2="28" stroke="#475569" strokeWidth="1.5" strokeDasharray="8 6" />
                      <line x1="0" y1="8" x2="320" y2="8" stroke="#E5A918" strokeOpacity="0.25" strokeWidth="1" />
                      <line x1="0" y1="48" x2="320" y2="48" stroke="#E04438" strokeOpacity="0.25" strokeWidth="1" />
                    </svg>

                    {/* Microbús SVG 1 */}
                    <div className="absolute top-2.5 left-0 animate-bus-flow-1">
                      <svg width="36" height="16" viewBox="0 0 36 16" fill="none" aria-hidden="true">
                        <rect x="1" y="2" width="32" height="11" rx="3" fill="#E04438" stroke="#FFFFFF" strokeWidth="0.8" />
                        <rect x="4" y="4" width="6" height="4" rx="1" fill="#F8FAFC" />
                        <rect x="12" y="4" width="6" height="4" rx="1" fill="#F8FAFC" />
                        <rect x="20" y="4" width="9" height="4" rx="1" fill="#E5A918" />
                        <circle cx="8" cy="13.5" r="2" fill="#14171C" stroke="#B8BCC0" strokeWidth="0.8" />
                        <circle cx="25" cy="13.5" r="2" fill="#14171C" stroke="#B8BCC0" strokeWidth="0.8" />
                      </svg>
                    </div>

                    {/* Microbús SVG 2 */}
                    <div className="absolute top-7 left-0 animate-bus-flow-2">
                      <svg width="36" height="16" viewBox="0 0 36 16" fill="none" aria-hidden="true">
                        <rect x="1" y="2" width="32" height="11" rx="3" fill="#E5A918" stroke="#181B20" strokeWidth="0.8" />
                        <rect x="4" y="4" width="6" height="4" rx="1" fill="#181B20" />
                        <rect x="12" y="4" width="6" height="4" rx="1" fill="#181B20" />
                        <rect x="20" y="4" width="9" height="4" rx="1" fill="#FFFFFF" />
                        <circle cx="8" cy="13.5" r="2" fill="#14171C" stroke="#FFFFFF" strokeWidth="0.8" />
                        <circle cx="25" cy="13.5" r="2" fill="#14171C" stroke="#FFFFFF" strokeWidth="0.8" />
                      </svg>
                    </div>

                    {/* Microbús SVG 3 */}
                    <div className="absolute top-2.5 left-0 animate-bus-flow-3">
                      <svg width="34" height="15" viewBox="0 0 36 16" fill="none" aria-hidden="true">
                        <rect x="1" y="2" width="32" height="11" rx="3" fill="#B8BCC0" stroke="#181B20" strokeWidth="0.8" />
                        <rect x="4" y="4" width="7" height="4" rx="1" fill="#181B20" />
                        <rect x="13" y="4" width="7" height="4" rx="1" fill="#181B20" />
                        <rect x="22" y="4" width="7" height="4" rx="1" fill="#E04438" />
                        <circle cx="8" cy="13.5" r="2" fill="#14171C" stroke="#FFFFFF" strokeWidth="0.8" />
                        <circle cx="25" cy="13.5" r="2" fill="#14171C" stroke="#FFFFFF" strokeWidth="0.8" />
                      </svg>
                    </div>

                    <div className="absolute right-2.5 top-2 px-2 py-0.5 rounded bg-[#14171C]/90 border border-white/10 text-[9px] font-mono text-emerald-400">
                      987 UDS ACTIVAS
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                    <span>{activeScenario.statusText}</span>
                    <span className="font-mono text-white font-semibold">
                      Costo Reg. Bs. {formatBs(GAMS_BASELINE_METRICS.regulatoryTotalBs)}/mes
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4 TARJETAS FLOTANTES CON SOLAPAMIENTO NEGATIVO (-mt-14)                   */}
      {/* ========================================================================= */}
      <section
        className="relative z-20 -mt-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        data-purpose="core-feature-cards"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Tarjeta 1: Motor Econométrico COV */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-[#E04438]/50 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 text-[#D32F2F] flex items-center justify-center mb-4 group-hover:bg-[#D32F2F] group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#D32F2F]">
              Bs. 18.761,03 / mes
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Motor Econométrico COV
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Estructura auditada de OPEX, depreciación a 120 meses y retorno WACC 11% calibrada a Diésel Bs. 17,95/l.
            </p>
          </div>

          {/* Tarjeta 2: Red Operativa Sucre */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-[#E5A918]/60 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mb-4 group-hover:bg-[#E5A918] group-hover:text-[#181B20] transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700">
              987 uds · 32 rutas · 265.569 pax/día
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Red Operativa Sucre
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Modelación sobre 82.475 km diarios recorridos e índice de productividad sistémico IPK de 3,22 pax/km.
            </p>
          </div>

          {/* Tarjeta 3: Mantenimiento Auditado v2 */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-slate-500/50 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-[#1F2328] flex items-center justify-center mb-4 group-hover:bg-[#1F2328] group-hover:text-[#E5A918] transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
                <path
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
              Bs. 2.840,17/mes · 52 ítems
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Mantenimiento Auditado v2
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Planilla técnica desagregada en 52 ítems para flota Nissan Civilian (25,14% variable y 74,86% fijo).
            </p>
          </div>

          {/* Tarjeta 4: Trazabilidad & Auditoría */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-emerald-500/50 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center mb-4 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              Bitácora + PDF / Excel
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Trazabilidad & Auditoría
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Registro inmutable de cada ajuste de parámetro, aislamiento multi-tenant y exportación oficial homologada.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

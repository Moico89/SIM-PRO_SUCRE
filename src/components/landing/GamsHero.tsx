'use client';

import React, { useState } from 'react';
import {
  GAMS_STRUCTURAL_METRICS,
  OFFICIAL_TARIFF_CATEGORIES,
  SUCRE_CORRIDOR_NODES,
  type OfficialTariffId,
} from './gamsData';

interface GamsHeroProps {
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

export default function GamsHero({ onOpenLogin, onOpenSimulator }: GamsHeroProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<OfficialTariffId>('adulto');

  const activeCategory =
    OFFICIAL_TARIFF_CATEGORIES.find((cat) => cat.id === selectedCategoryId) ||
    OFFICIAL_TARIFF_CATEGORIES[0];

  const fareRatioPct = Math.round((activeCategory.fareBs / 4.0) * 100);
  const socialProtectionPct = activeCategory.socialDiscountPct;
  const gaugeRadius = 24;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference - (socialProtectionPct / 100) * gaugeCircumference;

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
                GAMS · Secretaría Municipal de Movilidad Urbana · {GAMS_STRUCTURAL_METRICS.resolutionCode}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white leading-[1.15] tracking-tight">
                Tarify OS —{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E5A918] via-amber-300 to-[#E04438]">
                  Gobernanza Tarifaria Municipal de Sucre
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Plataforma econométrica oficial para el cálculo del{' '}
                <strong className="text-white font-semibold">
                  Costo de Operación Vehicular (COV)
                </strong>
                , simulación en vivo de escenarios tarifarios, gestión técnica de flota y mantenimiento,
                emisión de reportes ejecutivos PDF/Excel y auditoría institucional con control{' '}
                <strong className="text-[#E5A918] font-mono">RBAC</strong> y respaldo{' '}
                <strong className="text-emerald-400 font-mono">
                  {GAMS_STRUCTURAL_METRICS.auditHashStandard}
                </strong>
                .
              </p>

              {/* 3 Capacidades Principales de la Plataforma */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto lg:mx-0 pt-1">
                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 hover:border-[#E5A918]/40 px-3.5 py-3 text-left transition-colors">
                  <div className="w-7 h-7 rounded-lg bg-[#E5A918]/15 border border-[#E5A918]/30 text-[#E5A918] flex items-center justify-center mb-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                  <div className="text-xs font-extrabold text-white leading-snug">
                    Motor Econométrico COV
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Cálculo de costos y equilibrio tarifario
                  </div>
                </div>

                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 hover:border-[#E04438]/40 px-3.5 py-3 text-left transition-colors">
                  <div className="w-7 h-7 rounded-lg bg-[#E04438]/15 border border-[#E04438]/30 text-[#E04438] flex items-center justify-center mb-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                  <div className="text-xs font-extrabold text-white leading-snug">
                    Escenarios &amp; Reportes
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Simulación en vivo, PDF y Excel
                  </div>
                </div>

                <div className="rounded-xl bg-[#1C2027]/90 border border-white/10 hover:border-emerald-400/40 px-3.5 py-3 text-left transition-colors">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mb-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                  <div className="text-xs font-extrabold text-white leading-snug">
                    Gobernanza &amp; Auditoría
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    Control RBAC y bitácora SHA-256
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

            {/* Columna Derecha: Tablero Oficial R.M. 048/2026 + Mapa Animado Sucre */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#1B1F26]/95 border border-white/12 p-5 shadow-2xl backdrop-blur-md">
                {/* Barra superior ventana */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E04438]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E5A918]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B8BCC0]" />
                    <span className="text-[11px] font-mono text-slate-200 font-semibold ml-1.5">
                      TABLERO OFICIAL · R.M. 048/2026
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-300 bg-[#14171C] px-2.5 py-1 rounded border border-emerald-500/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    ESCALA LEGAL VIGENTE
                  </div>
                </div>

                {/* Selector Interactivo de las 6 Categorías Oficiales R.M. 048/2026 */}
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Seleccione Categoría Tarifaria (6 Segmentos)
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border ${activeCategory.badgeClass}`}
                    >
                      {activeCategory.socialDiscountLabel}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-2 sm:grid-cols-3 gap-1.5"
                    role="tablist"
                    aria-label="Categorías oficiales del tarifario R.M. 048/2026"
                  >
                    {OFFICIAL_TARIFF_CATEGORIES.map((category) => {
                      const isSelected = category.id === activeCategory.id;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setSelectedCategoryId(category.id)}
                          className={`px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer border flex items-center justify-between gap-1 ${
                            isSelected
                              ? 'bg-[#E04438] border-[#E04438] text-white shadow-md shadow-red-950/50'
                              : 'bg-[#14171C] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{category.shortLabel}</span>
                          <span
                            className={`font-mono text-[10px] shrink-0 ${
                              isSelected ? 'text-amber-100' : 'text-[#E5A918]'
                            }`}
                          >
                            {category.fareDisplay}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visor Principal de Tarifa Legal + Medidor Animado de Protección Social */}
                <div className="mt-4 rounded-xl bg-[#14171C] border border-white/10 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        {activeCategory.label}
                      </div>
                      <div className="flex items-baseline gap-2.5 mt-1">
                        <span
                          className={`text-3xl sm:text-4xl font-extrabold font-mono tracking-tight ${activeCategory.accentTextClass}`}
                        >
                          {activeCategory.fareDisplay}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          / pasaje urbano
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                        {activeCategory.eligibilityNote}
                      </div>
                    </div>

                    {/* Medidor Radial SVG de Protección Social */}
                    <div className="flex items-center gap-3 sm:flex-col sm:gap-1 shrink-0 bg-[#1B1F26] rounded-xl px-3.5 py-2.5 border border-white/10">
                      <div className="relative w-14 h-14 flex items-center justify-center">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                          <circle
                            cx="30"
                            cy="30"
                            r={gaugeRadius}
                            fill="none"
                            stroke="#2A303A"
                            strokeWidth="5"
                          />
                          <circle
                            cx="30"
                            cy="30"
                            r={gaugeRadius}
                            fill="none"
                            stroke={socialProtectionPct === 0 ? '#E5A918' : '#10B981'}
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={gaugeCircumference}
                            strokeDashoffset={gaugeDashOffset}
                            className="transition-all duration-500 ease-out"
                          />
                        </svg>
                        <span className="absolute text-[11px] font-mono font-extrabold text-white">
                          {socialProtectionPct === 0
                            ? 'Base'
                            : `${socialProtectionPct.toLocaleString('es-BO')}%`}
                        </span>
                      </div>
                      <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold text-center">
                        Protección Social
                      </span>
                    </div>
                  </div>

                  {/* Barra Animada de Proporción Tarifa vs Protección Social */}
                  <div className="mt-3.5 pt-3 border-t border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">
                        {activeCategory.legalBasis}
                      </span>
                      <span className="text-slate-200 font-semibold">
                        Tarifa {fareRatioPct}% · Desc. {socialProtectionPct.toLocaleString('es-BO')}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full transition-all duration-500 ease-out ${activeCategory.barColorClass}`}
                        style={{ width: `${fareRatioPct}%` }}
                      />
                      <div
                        className="h-full bg-emerald-500/75 transition-all duration-500 ease-out"
                        style={{ width: `${socialProtectionPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Mapa Animado de Corredores Urbanos de Sucre en SVG */}
                <div className="mt-4 rounded-xl bg-[#14171C] border border-white/10 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono mb-2">
                    <span className="uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E04438] animate-pulse" />
                      Red de Corredores Urbanos · Sucre
                    </span>
                    <span className="text-[#E5A918]">
                      Red Municipal · Ciudad Blanca
                    </span>
                  </div>

                  <div className="relative rounded-lg bg-[#101318] border border-white/10 overflow-hidden">
                    <svg
                      className="w-full h-36 sm:h-40 block"
                      viewBox="0 0 340 124"
                      role="img"
                      aria-label="Mapa animado de corredores urbanos de Sucre conectando San Juanillo, Plaza 25 de Mayo, Mercado Campesino y El Rollo"
                    >
                      <defs>
                        <pattern id="sucreMapGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                          <path
                            d="M 20 0 L 0 0 0 20"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeOpacity="0.04"
                            strokeWidth="0.8"
                          />
                        </pattern>
                        <linearGradient id="corridorRedGold" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#E04438" />
                          <stop offset="50%" stopColor="#E5A918" />
                          <stop offset="100%" stopColor="#E04438" />
                        </linearGradient>
                        <linearGradient id="corridorGoldEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#E5A918" />
                          <stop offset="100%" stopColor="#10B981" />
                        </linearGradient>
                      </defs>

                      {/* Fondo reticulado cartográfico */}
                      <rect width="340" height="124" fill="url(#sucreMapGrid)" />

                      {/* Vías secundarias estilizadas */}
                      <path
                        d="M 16 96 Q 92 78 166 64 T 324 54"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="1.2"
                        strokeOpacity="0.45"
                      />
                      <path
                        d="M 42 114 Q 112 90 166 64 T 268 32"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="1.2"
                        strokeOpacity="0.45"
                      />

                      {/* Corredor Troncal 1: San Juanillo -> Plaza 25 de Mayo -> El Rollo */}
                      <path
                        id="corridorPath1"
                        d="M 62 30 C 102 36, 126 56, 166 64 C 212 72, 248 88, 292 96"
                        fill="none"
                        stroke="#E04438"
                        strokeOpacity="0.25"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 62 30 C 102 36, 126 56, 166 64 C 212 72, 248 88, 292 96"
                        fill="none"
                        stroke="url(#corridorRedGold)"
                        strokeWidth="2"
                        strokeDasharray="6 6"
                        className="animate-dash-flow"
                      />

                      {/* Corredor Troncal 2: Mercado Campesino -> Plaza 25 de Mayo -> Sur-Oeste */}
                      <path
                        id="corridorPath2"
                        d="M 268 32 C 234 46, 204 54, 166 64 C 122 76, 86 92, 34 102"
                        fill="none"
                        stroke="#E5A918"
                        strokeOpacity="0.22"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 268 32 C 234 46, 204 54, 166 64 C 122 76, 86 92, 34 102"
                        fill="none"
                        stroke="url(#corridorGoldEmerald)"
                        strokeWidth="1.8"
                        strokeDasharray="7 7"
                        className="animate-dash-flow-slow"
                      />

                      {/* Corredor Periférico 3: San Juanillo -> Mercado Campesino -> El Rollo */}
                      <path
                        id="corridorPath3"
                        d="M 62 30 Q 168 14 268 32 Q 294 62 292 96"
                        fill="none"
                        stroke="#94A3B8"
                        strokeOpacity="0.2"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 62 30 Q 168 14 268 32 Q 294 62 292 96"
                        fill="none"
                        stroke="#CBD5E1"
                        strokeOpacity="0.7"
                        strokeWidth="1.4"
                        strokeDasharray="5 7"
                        className="animate-dash-flow-slow"
                      />

                      {/* Microbús SVG 1 en Corredor 1 */}
                      <g>
                        <rect
                          x="-9"
                          y="-4.5"
                          width="18"
                          height="9"
                          rx="2.5"
                          fill="#E04438"
                          stroke="#FFFFFF"
                          strokeWidth="0.9"
                        />
                        <rect x="-5.5" y="-2.5" width="4" height="3" rx="0.6" fill="#F8FAFC" />
                        <rect x="0.5" y="-2.5" width="5" height="3" rx="0.6" fill="#E5A918" />
                        <animateMotion dur="7.5s" repeatCount="indefinite" rotate="auto">
                          <mpath href="#corridorPath1" />
                        </animateMotion>
                      </g>

                      {/* Microbús SVG 2 en Corredor 2 */}
                      <g>
                        <rect
                          x="-9"
                          y="-4.5"
                          width="18"
                          height="9"
                          rx="2.5"
                          fill="#E5A918"
                          stroke="#14171C"
                          strokeWidth="0.9"
                        />
                        <rect x="-5.5" y="-2.5" width="4" height="3" rx="0.6" fill="#14171C" />
                        <rect x="0.5" y="-2.5" width="5" height="3" rx="0.6" fill="#FFFFFF" />
                        <animateMotion dur="8.8s" begin="-2.6s" repeatCount="indefinite" rotate="auto">
                          <mpath href="#corridorPath2" />
                        </animateMotion>
                      </g>

                      {/* Microbús SVG 3 en Corredor 3 */}
                      <g>
                        <rect
                          x="-8.5"
                          y="-4"
                          width="17"
                          height="8"
                          rx="2.2"
                          fill="#E2E8F0"
                          stroke="#14171C"
                          strokeWidth="0.9"
                        />
                        <rect x="-5" y="-2" width="4" height="2.6" rx="0.5" fill="#1F2328" />
                        <rect x="0.5" y="-2" width="4.5" height="2.6" rx="0.5" fill="#E04438" />
                        <animateMotion dur="10.4s" begin="-5.1s" repeatCount="indefinite" rotate="auto">
                          <mpath href="#corridorPath3" />
                        </animateMotion>
                      </g>

                      {/* 4 Nodos Pulsantes de Sectores Emblemáticos de Sucre */}
                      {SUCRE_CORRIDOR_NODES.map((node) => (
                        <g key={node.id}>
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={node.isPrimaryHub ? 9 : 6.5}
                            fill={node.isPrimaryHub ? '#E04438' : '#E5A918'}
                            fillOpacity="0.28"
                            className="animate-node-ring"
                          />
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={node.isPrimaryHub ? 5.2 : 3.8}
                            fill={node.isPrimaryHub ? '#E04438' : '#E5A918'}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                          <text
                            x={node.labelX}
                            y={node.labelY}
                            textAnchor={node.labelAnchor}
                            fill={node.isPrimaryHub ? '#FFFFFF' : '#CBD5E1'}
                            fontSize={node.isPrimaryHub ? '9.5' : '8.5'}
                            fontWeight={node.isPrimaryHub ? '700' : '600'}
                            fontFamily="ui-sans-serif, system-ui, sans-serif"
                          >
                            {node.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4 TARJETAS FLOTANTES ESTRUCTURALES (-mt-14)                               */}
      {/* ========================================================================= */}
      <section
        className="relative z-20 -mt-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        data-purpose="core-feature-cards"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Tarjeta 1: Tarifario Legal R.M. 048/2026 */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-[#E04438]/50 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 text-[#D32F2F] flex items-center justify-center mb-4 group-hover:bg-[#D32F2F] group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#D32F2F]">
              6 Categorías · Bs. 4,00 → Bs. 0,00
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Tarifario Legal R.M. 048/2026
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Escala municipal oficial vigente con protección diferenciada para adultos mayores, estudiantes, escolares y personas con discapacidad.
            </p>
          </div>

          {/* Tarjeta 2: Red de 32 Rutas y 987 Unidades */}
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
              Cobertura Urbana Integral
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Red de 32 Rutas y 987 Unidades
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Representación operativa de todos los corredores urbanos de Sucre conectando centro histórico, mercados y zonas periféricas.
            </p>
          </div>

          {/* Tarjeta 3: Planilla Técnica de 52 Ítems */}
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
              Desagregación Mecánica COV
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Planilla Técnica de 52 Ítems
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Auditoría estructurada de mantenimiento preventivo y correctivo por componente, editable únicamente dentro del simulador homologado.
            </p>
          </div>

          {/* Tarjeta 4: Bitácora Inmutable SHA-256 */}
          <div className="bg-white rounded-2xl p-6 shadow-xl shadow-slate-300/60 border border-slate-200 hover:-translate-y-1.5 hover:shadow-2xl hover:border-emerald-500/50 transition-all duration-300 group">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center mb-4 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              Sellado Criptográfico + PDF / Excel
            </span>
            <h2 className="text-base font-extrabold text-[#181B20] mt-1 mb-2">
              Bitácora Inmutable SHA-256
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Registro trazable de cada sesión técnica, control de acceso RBAC por entidad y exportación oficial de actas verificables.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

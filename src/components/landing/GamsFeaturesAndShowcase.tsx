'use client';

import React, { useState } from 'react';
import {
  CONCERTATION_ACTORS,
  COV_ARCHITECTURE_PILLARS,
  GAMS_STRUCTURAL_METRICS,
  type CovPillarId,
} from './gamsData';

interface GamsFeaturesAndShowcaseProps {
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

const PILLAR_NODE_COORDS: Record<
  CovPillarId,
  { y: number; pathD: string }
> = {
  'costos-variables': {
    y: 36,
    pathD: 'M 152 36 C 204 36, 212 110, 260 116',
  },
  'costos-fijos': {
    y: 92,
    pathD: 'M 152 92 C 200 92, 216 118, 258 122',
  },
  'mantenimiento-52': {
    y: 148,
    pathD: 'M 152 148 C 200 148, 216 130, 258 128',
  },
  'capital-depreciacion': {
    y: 204,
    pathD: 'M 152 204 C 204 204, 212 140, 260 134',
  },
};

export default function GamsFeaturesAndShowcase({
  onOpenLogin,
  onOpenSimulator,
}: GamsFeaturesAndShowcaseProps) {
  const [selectedPillarId, setSelectedPillarId] = useState<CovPillarId>('costos-variables');

  const activePillar =
    COV_ARCHITECTURE_PILLARS.find((pillar) => pillar.id === selectedPillarId) ||
    COV_ARCHITECTURE_PILLARS[0];

  return (
    <>
      {/* ========================================================================= */}
      {/* SHOWCASE: DIAGRAMA INTERACTIVO ANIMADO DE ARQUITECTURA COV                */}
      {/* ========================================================================= */}
      <section
        id="consola"
        className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        data-purpose="cov-architecture-showcase"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Panel Izquierdo: Diagrama Interactivo Animado de Arquitectura COV */}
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
                    Tarify OS — Arquitectura Econométrica COV
                  </span>
                </div>
                <span className="text-[11px] font-mono bg-[#14171C] text-[#E5A918] px-2.5 py-0.5 rounded border border-white/10">
                  {GAMS_STRUCTURAL_METRICS.resolutionCode} · {GAMS_STRUCTURAL_METRICS.auditHashStandard}
                </span>
              </div>

              {/* Barra Interactiva de 4 Pilares */}
              <div className="px-4 sm:px-5 pt-4 pb-3 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                    4 Pilares Auditables del Modelo COV (Seleccione un pilar)
                  </span>
                  <span className="text-[10px] font-mono text-[#D32F2F] font-bold">
                    {activePillar.code}
                  </span>
                </div>
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  role="tablist"
                  aria-label="Pilares de arquitectura COV"
                >
                  {COV_ARCHITECTURE_PILLARS.map((pillar) => {
                    const isSelected = pillar.id === activePillar.id;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedPillarId(pillar.id)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer text-left ${
                          isSelected
                            ? 'bg-[#1F2328] text-white border-[#1F2328] shadow-md'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: pillar.accentHex }}
                          />
                          <span className="truncate">{pillar.shortTitle}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lienzo SVG Animado de Flujo COV -> Núcleo Tarify OS -> Gobernanza */}
              <div className="p-4 sm:p-5 bg-[#14171C] relative overflow-hidden">
                <div className="absolute inset-0 isometric-grid opacity-20 pointer-events-none" />

                <svg
                  className="w-full h-auto block relative z-10"
                  viewBox="0 0 560 242"
                  role="img"
                  aria-label="Diagrama animado de flujo desde los 4 pilares COV hacia el núcleo Tarify OS COV y sus salidas de Auditoría SHA-256 y Respaldo R.M. 048/2026"
                >
                  <defs>
                    <radialGradient id="coreGlowGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#E04438" stopOpacity="0.35" />
                      <stop offset="65%" stopColor="#E5A918" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#14171C" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="outShaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#E5A918" />
                      <stop offset="100%" stopColor="#10B981" />
                    </linearGradient>
                    <linearGradient id="outRmGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#E04438" />
                      <stop offset="100%" stopColor="#E5A918" />
                    </linearGradient>
                  </defs>

                  {/* Halo del núcleo central */}
                  <circle cx="300" cy="124" r="64" fill="url(#coreGlowGrad)" />

                  {/* Líneas de flujo de entrada desde los 4 pilares hacia el núcleo */}
                  {COV_ARCHITECTURE_PILLARS.map((pillar) => {
                    const coords = PILLAR_NODE_COORDS[pillar.id];
                    const isSelected = pillar.id === activePillar.id;
                    const pathId = `covFlow-${pillar.id}`;
                    return (
                      <g key={pillar.id}>
                        <path
                          id={pathId}
                          d={coords.pathD}
                          fill="none"
                          stroke={isSelected ? pillar.accentHex : '#475569'}
                          strokeOpacity={isSelected ? 0.32 : 0.25}
                          strokeWidth={isSelected ? 5 : 2.5}
                          strokeLinecap="round"
                        />
                        <path
                          d={coords.pathD}
                          fill="none"
                          stroke={isSelected ? pillar.accentHex : '#94A3B8'}
                          strokeOpacity={isSelected ? 1 : 0.5}
                          strokeWidth={isSelected ? 2.4 : 1.4}
                          strokeDasharray="6 6"
                          className={isSelected ? 'animate-dash-flow' : 'animate-dash-flow-slow'}
                        />
                        {isSelected && (
                          <circle r="4" fill="#E5A918" stroke="#FFFFFF" strokeWidth="1.2">
                            <animateMotion dur="2.1s" repeatCount="indefinite">
                              <mpath href={`#${pathId}`} />
                            </animateMotion>
                          </circle>
                        )}
                      </g>
                    );
                  })}

                  {/* Líneas de flujo de salida hacia Auditoría SHA-256 y Respaldo R.M. 048/2026 */}
                  <path
                    id="covOutSha"
                    d="M 342 114 C 378 106, 386 74, 418 74"
                    fill="none"
                    stroke="#10B981"
                    strokeOpacity="0.25"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 342 114 C 378 106, 386 74, 418 74"
                    fill="none"
                    stroke="url(#outShaGrad)"
                    strokeWidth="2.2"
                    strokeDasharray="6 6"
                    className="animate-dash-flow"
                  />
                  <circle r="3.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1">
                    <animateMotion dur="2.4s" repeatCount="indefinite">
                      <mpath href="#covOutSha" />
                    </animateMotion>
                  </circle>

                  <path
                    id="covOutRm"
                    d="M 342 134 C 378 142, 386 172, 418 172"
                    fill="none"
                    stroke="#E04438"
                    strokeOpacity="0.25"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 342 134 C 378 142, 386 172, 418 172"
                    fill="none"
                    stroke="url(#outRmGrad)"
                    strokeWidth="2.2"
                    strokeDasharray="6 6"
                    className="animate-dash-flow"
                  />
                  <circle r="3.5" fill="#E04438" stroke="#FFFFFF" strokeWidth="1">
                    <animateMotion dur="2.6s" begin="-1.1s" repeatCount="indefinite">
                      <mpath href="#covOutRm" />
                    </animateMotion>
                  </circle>

                  {/* 4 Nodos de Pilares Clicables (Izquierda) */}
                  {COV_ARCHITECTURE_PILLARS.map((pillar) => {
                    const coords = PILLAR_NODE_COORDS[pillar.id];
                    const isSelected = pillar.id === activePillar.id;
                    return (
                      <g
                        key={pillar.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspeccionar ${pillar.title}`}
                        onClick={() => setSelectedPillarId(pillar.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedPillarId(pillar.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          x="12"
                          y={coords.y - 20}
                          width="140"
                          height="40"
                          rx="10"
                          fill={isSelected ? '#232832' : '#1A1E25'}
                          stroke={isSelected ? pillar.accentHex : '#334155'}
                          strokeWidth={isSelected ? 2 : 1.1}
                        />
                        <circle cx="26" cy={coords.y} r="4.5" fill={pillar.accentHex} />
                        <text
                          x="38"
                          y={coords.y - 3}
                          fill="#FFFFFF"
                          fontSize="9.8"
                          fontWeight="700"
                          fontFamily="ui-sans-serif, system-ui, sans-serif"
                        >
                          {pillar.shortTitle}
                        </text>
                        <text
                          x="38"
                          y={coords.y + 10}
                          fill={isSelected ? '#E5A918' : '#94A3B8'}
                          fontSize="7.8"
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                        >
                          {pillar.code} · {pillar.tag.slice(0, 16)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Núcleo Central Rotatorio/Pulsante: Tarify OS COV */}
                  <g>
                    <circle
                      cx="300"
                      cy="124"
                      r="44"
                      fill="none"
                      stroke="#E5A918"
                      strokeOpacity="0.5"
                      strokeWidth="1.4"
                      strokeDasharray="6 5"
                      className="animate-core-spin"
                    />
                    <circle
                      cx="300"
                      cy="124"
                      r="36"
                      fill="#1B1F26"
                      stroke="#E04438"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx="300"
                      cy="124"
                      r="30"
                      fill="#14171C"
                      stroke="#FFFFFF"
                      strokeOpacity="0.12"
                      strokeWidth="1"
                    />
                    <text
                      x="300"
                      y="117"
                      textAnchor="middle"
                      fill="#E5A918"
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      NÚCLEO
                    </text>
                    <text
                      x="300"
                      y="130"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="ui-sans-serif, system-ui, sans-serif"
                    >
                      Tarify OS
                    </text>
                    <text
                      x="300"
                      y="141"
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="8"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      MOTOR COV
                    </text>
                  </g>

                  {/* Nodo Salida 1: Auditoría SHA-256 */}
                  <g>
                    <rect
                      x="418"
                      y="46"
                      width="130"
                      height="56"
                      rx="11"
                      fill="#1A1E25"
                      stroke="#10B981"
                      strokeWidth="1.6"
                    />
                    <circle cx="434" cy="64" r="4" fill="#10B981" />
                    <text
                      x="444"
                      y="67"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="ui-sans-serif, system-ui, sans-serif"
                    >
                      Auditoría SHA-256
                    </text>
                    <text
                      x="430"
                      y="84"
                      fill="#94A3B8"
                      fontSize="8"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      Bitácora inmutable
                    </text>
                    <text
                      x="430"
                      y="94"
                      fill="#6EE7B7"
                      fontSize="7.6"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      RBAC · Actas PDF/XLS
                    </text>
                  </g>

                  {/* Nodo Salida 2: Respaldo R.M. 048/2026 */}
                  <g>
                    <rect
                      x="418"
                      y="144"
                      width="130"
                      height="56"
                      rx="11"
                      fill="#1A1E25"
                      stroke="#E5A918"
                      strokeWidth="1.6"
                    />
                    <circle cx="434" cy="162" r="4" fill="#E04438" />
                    <text
                      x="444"
                      y="165"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="ui-sans-serif, system-ui, sans-serif"
                    >
                      R.M. 048/2026
                    </text>
                    <text
                      x="430"
                      y="182"
                      fill="#94A3B8"
                      fontSize="8"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      Respaldo normativo
                    </text>
                    <text
                      x="430"
                      y="192"
                      fill="#E5A918"
                      fontSize="7.6"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      6 Categorías · Sucre
                    </text>
                  </g>
                </svg>
              </div>

              {/* Panel Explicativo Dinámico del Pilar Seleccionado */}
              <div className="p-5 sm:p-6 bg-white border-t border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${activePillar.badgeClass}`}
                    >
                      {activePillar.code} · {activePillar.tag}
                    </span>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#181B20] mt-1.5">
                      {activePillar.title}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                    Modelado en Simulador
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {activePillar.summary}
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activePillar.auditCriteria.map((criterion) => (
                    <li
                      key={criterion}
                      className="rounded-xl bg-slate-50 border border-slate-200/90 p-3 text-[11px] text-slate-700 leading-relaxed flex items-start gap-2"
                    >
                      <svg
                        className="w-3.5 h-3.5 text-[#D32F2F] shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M5 13l4 4L19 7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.4"
                        />
                      </svg>
                      <span>{criterion}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-xl bg-[#1F2328] text-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#E5A918]">Integración COV:</span>
                  <span className="text-slate-200">{activePillar.governanceOutput}</span>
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
                Tarify OS reemplaza hojas de cálculo dispersas por un motor econométrico transparente y
                verificable, permitiendo a la Comisión Tarifaria de Sucre auditar los 4 pilares del COV
                sin exponer estimaciones volátiles fuera de sesión técnica.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#D32F2F] text-white flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  1
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Canasta Técnica de 4 Pilares Homologados
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Integra costos variables, costos fijos laborales, planilla mecánica de{' '}
                    {GAMS_STRUCTURAL_METRICS.maintenanceItemsCount} ítems y reposición de capital en un único
                    entorno parametrizable.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#E5A918] text-[#181B20] flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  2
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Protección Social Multi-Categoría R.M. 048/2026
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Resguarda la escala oficial vigente desde Bs. 4,00 (Adulto) hasta Bs. 0,00 (Discapacidad y
                    menores de 5 años) en las {GAMS_STRUCTURAL_METRICS.routesCount} rutas urbanas.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#1F2328] text-white flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-sm">
                  3
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#181B20]">
                    Sellado Criptográfico SHA-256 en Cada Sesión
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Cada simulación y acta de concertación genera una huella digital inmutable auditable por
                    el GAM Sucre, operadores y Control Social.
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
                Cada fórmula de la arquitectura COV queda documentada para auditoría técnica municipal y veeduría ciudadana verificable.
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
                Evalúa mantenimiento de 52 ítems, depreciación y reposición ordenada para las 987 unidades del transporte urbano.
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
                Respalda las 6 categorías diferenciadas de la R.M. 048/2026: Adulto, Adulto Mayor, Universitario, Colegial, Escolar y Discapacidad.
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
                Seguimiento técnico por corredor urbano y auditoría con bitácora SHA-256 para respaldar decisiones del GAM Sucre.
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
              <span className="text-xs font-mono text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full">
                Gestión Municipal 2026-2031 · {GAMS_STRUCTURAL_METRICS.resolutionCode}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6">
              {CONCERTATION_ACTORS.map((actor) => (
                <div
                  key={actor.code}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:bg-white hover:shadow-md hover:border-slate-300 transition-all"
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

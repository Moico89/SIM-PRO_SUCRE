'use client';

import React, { useState } from 'react';
import { NAV_LINKS, type NavSectionId } from './gamsData';

interface GamsHeaderProps {
  activeNav: NavSectionId;
  onSelectNav: (id: NavSectionId) => void;
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

export default function GamsHeader({
  activeNav,
  onSelectNav,
  onOpenLogin,
  onOpenSimulator,
}: GamsHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (id: NavSectionId) => {
    onSelectNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm" data-purpose="site-navigation">
      {/* Franja Institucional Superior (Estilo Ciudad Blanca / sucre.bo) */}
      <div className="bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between text-[11px] text-slate-600">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#E5A918]" />
              <span className="w-2 h-2 rounded-full bg-[#B8BCC0]" />
              <span className="w-2 h-2 rounded-full bg-[#E04438]" />
            </span>
            <span className="font-semibold text-slate-700 truncate">
              Gobierno Autónomo Municipal de Sucre · Plataforma Oficial de Gobernanza Tarifaria
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 shrink-0 text-slate-500 font-medium">
            <span>Secretaría Municipal de Movilidad Urbana</span>
            <span className="text-slate-300">|</span>
            <span className="font-mono text-[#D32F2F] font-semibold">R.M. 048/2026</span>
          </div>
        </div>
      </div>

      {/* Banda Principal Blanca con Logotipo Oficial GAMS */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
          <a
            href="#inicio"
            onClick={() => handleNavClick('inicio')}
            className="flex items-center gap-3 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E04438] rounded-md"
          >
            <img
              src="/logo_gams.png"
              alt="SUCRE Renace Gestión 2026-2031 — Gobierno Autónomo Municipal de Sucre"
              className="w-auto h-10 sm:h-12 md:h-14 object-contain"
            />
          </a>

          {/* Botones de Acción Institucional (Desktop) */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F2328] hover:text-[#D32F2F] px-4 py-2 rounded-lg border border-slate-300 hover:border-[#1F2328] bg-white hover:bg-slate-50 transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              Iniciar Sesión
            </button>

            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-2 text-sm font-bold text-white bg-gradient-to-r from-[#D32F2F] to-[#E04438] hover:from-[#B71C1C] hover:to-[#D32F2F] px-5 py-2.5 rounded-lg shadow-sm shadow-red-900/20 hover:shadow-md transition-all cursor-pointer"
            >
              Ingresar al Simulador
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                />
              </svg>
            </button>
          </div>

          {/* Botón Menú Móvil (SVG limpio) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-[#1F2328] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Barra de Navegación Oscura Carbón (estilo sucre.bo) */}
      <nav className="bg-[#1F2328] text-slate-200 border-b border-[#2F353D]" aria-label="Navegación principal">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-11">
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center h-full">
            <a
              href="#inicio"
              onClick={() => handleNavClick('inicio')}
              aria-label="Inicio Tarify OS Sucre"
              className={`h-full px-3.5 flex items-center justify-center transition-colors border-r border-white/10 ${
                activeNav === 'inicio'
                  ? 'bg-[#E04438] text-white'
                  : 'bg-[#D32F2F] text-white hover:bg-[#E04438]'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </a>

            {NAV_LINKS.map((link) => {
              const isActive = activeNav === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => handleNavClick(link.id)}
                  className={`h-full px-4 flex items-center text-xs font-semibold tracking-wide border-r border-white/10 transition-colors ${
                    isActive
                      ? 'bg-[#2B3037] text-[#E5A918] border-b-2 border-b-[#E04438]'
                      : 'text-slate-200 hover:bg-[#2A2F36] hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>

          {/* Mobile Condensed Brand Tag */}
          <div className="md:hidden flex items-center gap-2 text-xs font-semibold text-white">
            <span className="px-2 py-0.5 rounded bg-[#E04438] text-[10px] font-bold uppercase tracking-wider">
              Tarify OS
            </span>
            <span className="text-slate-300 truncate">Gobernanza Sucre</span>
          </div>

          {/* Live Legal Tariff Indicator */}
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-200 shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E5A918]" />
            </span>
            <span className="hidden sm:inline text-slate-300">Tarifario Vigente ·</span>
            <span className="text-[#E5A918] font-bold">R.M. 048/2026</span>
          </div>
        </div>

        {/* Menú Móvil Desplegable */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#181B20] border-t border-white/10 px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((link) => {
                const isActive = activeNav === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={() => handleNavClick(link.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      isActive
                        ? 'bg-[#E04438]/20 border-[#E04438] text-white'
                        : 'bg-[#23272E] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-600 text-slate-100 text-xs font-semibold hover:bg-[#23272E] transition-colors cursor-pointer"
              >
                Iniciar Sesión Institucional
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSimulator();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#D32F2F] to-[#E04438] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Ingresar al Simulador
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}

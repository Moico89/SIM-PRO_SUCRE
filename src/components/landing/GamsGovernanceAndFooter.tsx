'use client';

import React, { useState } from 'react';
import {
  RBAC_TIERS,
  TECHNICAL_DOCUMENTS,
  type TechnicalDocument,
} from './gamsData';

interface GamsGovernanceAndFooterProps {
  onOpenLogin: () => void;
  onOpenSimulator: () => void;
}

export default function GamsGovernanceAndFooter({
  onOpenLogin,
  onOpenSimulator,
}: GamsGovernanceAndFooterProps) {
  const [selectedDoc, setSelectedDoc] = useState<TechnicalDocument | null>(null);
  const [contactEmail, setContactEmail] = useState('');
  const [contactEntity, setContactEntity] = useState('');
  const [subscriptionConfirmed, setSubscriptionConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleInstitutionalFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = contactEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Ingrese un correo electrónico institucional válido.');
      return;
    }

    setFormError(null);
    setSubscriptionConfirmed(true);
    setContactEmail('');
    setContactEntity('');
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* NIVELES DE ACCESO RBAC INSTITUCIONAL                                      */}
      {/* ========================================================================= */}
      <section
        id="rbac"
        className="py-20 sm:py-24 bg-slate-50 border-b border-slate-200"
        data-purpose="institutional-rbac-tiers"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#D32F2F]">
              Control de Acceso por Rol (RBAC)
            </span>
            <h2 className="text-3xl font-extrabold text-[#181B20] tracking-tight mt-1">
              Niveles de Acceso Institucional GAMS
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Arquitectura multi-perfil con aislamiento estricto para garantizar veeduría pública,
              concertación técnica y resguardo normativo municipal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
            {RBAC_TIERS.map((tier) => {
              const handleAction =
                tier.actionType === 'demo' ? onOpenSimulator : onOpenLogin;

              if (tier.isFeatured) {
                return (
                  <div
                    key={tier.id}
                    className="bg-white rounded-2xl border-2 border-[#E04438] shadow-xl p-7 sm:p-8 flex flex-col justify-between relative lg:-translate-y-2"
                  >
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#D32F2F] to-[#E04438] text-white text-[10px] uppercase tracking-wider font-extrabold px-3.5 py-1 rounded-full shadow-sm border border-[#E5A918]/60 whitespace-nowrap">
                      Concertación Activa
                    </div>

                    <div>
                      <div className="text-center pb-5 border-b border-slate-100">
                        <span className="text-[11px] font-extrabold text-[#D32F2F] uppercase tracking-widest">
                          {tier.levelLabel}
                        </span>
                        <h3 className="text-xl font-extrabold text-[#181B20] mt-1">
                          {tier.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                          {tier.subtitle}
                        </p>
                      </div>

                      <ul className="py-6 space-y-3 text-xs text-slate-700 font-medium">
                        {tier.capabilities.map((cap) => (
                          <li key={cap.text} className="flex items-start gap-2.5">
                            <svg
                              className="w-4 h-4 text-[#D32F2F] shrink-0 mt-0.5"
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
                            <span>{cap.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={handleAction}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#D32F2F] to-[#E04438] hover:from-[#B71C1C] hover:to-[#D32F2F] text-white font-bold text-sm shadow-md shadow-red-900/20 transition-all cursor-pointer"
                    >
                      {tier.ctaLabel}
                    </button>
                  </div>
                );
              }

              if (tier.isDark) {
                return (
                  <div
                    key={tier.id}
                    className="bg-[#181B20] rounded-2xl border border-slate-700 shadow-lg p-7 sm:p-8 flex flex-col justify-between text-white"
                  >
                    <div>
                      <div className="text-center pb-5 border-b border-white/10">
                        <span className="text-[11px] font-extrabold text-[#E5A918] uppercase tracking-widest">
                          {tier.levelLabel}
                        </span>
                        <h3 className="text-xl font-extrabold text-white mt-1">
                          {tier.title}
                        </h3>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                          {tier.subtitle}
                        </p>
                      </div>

                      <ul className="py-6 space-y-3 text-xs text-slate-200">
                        {tier.capabilities.map((cap) => (
                          <li key={cap.text} className="flex items-start gap-2.5">
                            <svg
                              className="w-4 h-4 text-[#E5A918] shrink-0 mt-0.5"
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
                            <span>{cap.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={handleAction}
                      className="w-full py-3 px-4 rounded-xl bg-[#E5A918] hover:bg-amber-400 text-[#181B20] font-extrabold text-sm shadow-md transition-all cursor-pointer"
                    >
                      {tier.ctaLabel}
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={tier.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8 flex flex-col justify-between hover:shadow-lg transition-all"
                >
                  <div>
                    <div className="text-center pb-5 border-b border-slate-100">
                      <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                        {tier.levelLabel}
                      </span>
                      <h3 className="text-xl font-extrabold text-[#181B20] mt-1">
                        {tier.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {tier.subtitle}
                      </p>
                    </div>

                    <ul className="py-6 space-y-3 text-xs">
                      {tier.capabilities.map((cap) => (
                        <li
                          key={cap.text}
                          className={`flex items-start gap-2.5 ${
                            cap.included ? 'text-slate-700' : 'text-slate-400'
                          }`}
                        >
                          {cap.included ? (
                            <svg
                              className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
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
                          ) : (
                            <svg
                              className="w-4 h-4 text-slate-300 shrink-0 mt-0.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                d="M6 18L18 6M6 6l12 12"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                              />
                            </svg>
                          )}
                          <span>{cap.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={handleAction}
                    className="w-full py-3 px-4 rounded-xl border border-slate-300 hover:border-[#1F2328] hover:bg-slate-50 font-bold text-sm text-[#1F2328] transition-colors cursor-pointer"
                  >
                    {tier.ctaLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* DOCUMENTACIÓN & RESOLUCIONES TÉCNICAS                                     */}
      {/* ========================================================================= */}
      <section id="normativa" className="py-20 sm:py-24 bg-white" data-purpose="technical-resolutions">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-extrabold text-[#D32F2F] uppercase tracking-widest">
                Respaldo Metodológico y Legal
              </span>
              <h2 className="text-3xl font-extrabold text-[#181B20] tracking-tight mt-1">
                Documentación & Resoluciones Técnicas
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D32F2F] hover:text-[#181B20] transition-colors cursor-pointer"
            >
              Validar parámetros dentro del simulador
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {TECHNICAL_DOCUMENTS.map((doc) => {
              const isExpanded = selectedDoc?.id === doc.id;
              return (
                <article
                  key={doc.id}
                  className="group rounded-2xl overflow-hidden border border-slate-200 bg-white hover:shadow-lg transition-all duration-300 flex flex-col"
                >
                  <div className="h-36 bg-[#181B20] relative overflow-hidden p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2 relative z-10">
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded ${doc.accentBadgeClass}`}>
                        {doc.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300">{doc.code}</span>
                    </div>

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="text-sm font-mono font-extrabold text-[#E5A918]">
                        {doc.metricHighlight}
                      </span>
                      <svg className="w-6 h-6 text-white/30 group-hover:text-[#E04438] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {doc.dateLabel}
                      </span>
                      <h3 className="text-sm font-extrabold text-[#181B20] group-hover:text-[#D32F2F] transition-colors mt-1 mb-2 leading-snug">
                        {doc.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{doc.summary}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(isExpanded ? null : doc)}
                        className="text-xs font-extrabold text-[#D32F2F] hover:text-[#181B20] flex items-center gap-1 cursor-pointer"
                      >
                        {isExpanded ? 'Ocultar detalle técnico' : 'Ver ficha metodológica'}
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Ficha Técnica Desplegable */}
          {selectedDoc && (
            <div className="mt-8 rounded-2xl bg-[#181B20] text-white p-6 border border-[#E5A918]/40 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-[#E04438] text-white">
                      {selectedDoc.code}
                    </span>
                    <span className="text-xs font-mono text-[#E5A918]">
                      {selectedDoc.metricHighlight}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold mt-2">{selectedDoc.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-3xl leading-relaxed">
                    {selectedDoc.summary} Todos los parámetros técnicos se auditan dentro del simulador
                    oficial del GAM Sucre (32 rutas urbanas, 987 unidades, planilla de 52 ítems) con
                    trazabilidad criptográfica SHA-256 bajo la R.M. 048/2026.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenSimulator}
                    className="px-4 py-2 rounded-lg bg-[#E5A918] hover:bg-amber-400 text-[#181B20] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Inspeccionar en Simulador
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    className="px-3 py-2 rounded-lg border border-white/20 text-slate-300 hover:text-white text-xs font-semibold cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* FOOTER INSTITUCIONAL GAM SUCRE                                            */}
      {/* ========================================================================= */}
      <footer
        id="contacto"
        className="bg-[#121418] text-slate-300 border-t border-white/10"
        data-purpose="site-footer"
      >
        {/* Franja Tricolor Institucional Sucre (Dorado · Plata · Rojo Coral) */}
        <div className="grid grid-cols-3 h-1.5 w-full" aria-hidden="true">
          <div className="bg-[#E5A918]" />
          <div className="bg-[#B8BCC0]" />
          <div className="bg-[#E04438]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            {/* Identidad GAMS */}
            <div className="md:col-span-4 space-y-4">
              <div className="inline-block bg-white rounded-xl p-2.5 shadow-sm">
                <img
                  src="/logo_gams.png"
                  alt="Gobierno Autónomo Municipal de Sucre — Sucre Renace Gestión 2026-2031"
                  className="w-auto h-10 object-contain"
                />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
                Plaza 25 de Mayo · Gobierno Autónomo Municipal de Sucre · Gestión 2026-2031.
                Plataforma oficial de modelación econométrica, auditoría del COV y concertación tarifaria.
              </p>

              <div className="flex items-center gap-2 text-[11px] font-mono text-[#E5A918]">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                  <path
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
                <span>Sucre, Chuquisaca — Estado Plurinacional de Bolivia</span>
              </div>
            </div>

            {/* Enlaces Plataforma */}
            <div className="md:col-span-2 space-y-3">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Plataforma
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <a className="hover:text-[#E5A918] transition-colors" href="#inicio">
                    Inicio
                  </a>
                </li>
                <li>
                  <a className="hover:text-[#E5A918] transition-colors" href="#consola">
                    Consola COV
                  </a>
                </li>
                <li>
                  <a className="hover:text-[#E5A918] transition-colors" href="#modulos">
                    Mesa de Concertación
                  </a>
                </li>
                <li>
                  <a className="hover:text-[#E5A918] transition-colors" href="#rbac">
                    Niveles RBAC
                  </a>
                </li>
                <li>
                  <a className="hover:text-[#E5A918] transition-colors" href="#normativa">
                    Normativa R.M. 048/2026
                  </a>
                </li>
              </ul>
            </div>

            {/* Escala Vigente R.M. 048/2026 */}
            <div className="md:col-span-2 space-y-3">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                R.M. 048/2026
              </h4>
              <ul className="space-y-2 text-xs text-slate-400 font-mono">
                <li>Adulto: Bs. 4,00</li>
                <li>Adulto Mayor: Bs. 3,00</li>
                <li>Universitario: Bs. 2,00</li>
                <li>Colegial: Bs. 1,00 · Esc.: Bs. 1,00</li>
                <li>Discap. / &lt;5 años: Bs. 0,00</li>
              </ul>
            </div>

            {/* Formulario de Consultas y Alertas Institucionales */}
            <div className="md:col-span-4 space-y-3">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Consultas y Alertas Regulatorias
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Registre su correo institucional para recibir notificaciones de actualización metodológica COV,
                resoluciones municipales R.M. 048/2026 y actas auditadas de la Comisión Tarifaria.
              </p>

              {subscriptionConfirmed ? (
                <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs space-y-2">
                  <div className="font-bold">Registro institucional confirmado.</div>
                  <p className="text-[11px] text-emerald-200/90">
                    La Secretaría Municipal de Movilidad Urbana notificará el próximo boletín técnico.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubscriptionConfirmed(false)}
                    className="text-[11px] font-bold underline text-white cursor-pointer"
                  >
                    Registrar otro correo
                  </button>
                </div>
              ) : (
                <form className="space-y-2.5" onSubmit={handleInstitutionalFormSubmit} noValidate>
                  <input
                    type="text"
                    value={contactEntity}
                    onChange={(e) => setContactEntity(e.target.value)}
                    placeholder="Unidad / Sindicato / Junta Vecinal (opcional)"
                    aria-label="Organización o entidad"
                    className="w-full bg-[#1B1F26] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#E5A918]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="correo@sucre.bo"
                      aria-label="Correo electrónico institucional"
                      className="w-full bg-[#1B1F26] border border-white/15 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#E5A918]"
                    />
                    <button
                      type="submit"
                      className="bg-[#E04438] hover:bg-[#D32F2F] text-white font-bold px-4 py-2 rounded-lg text-xs transition-colors shrink-0 cursor-pointer"
                    >
                      Enviar
                    </button>
                  </div>
                  {formError && (
                    <p className="text-[11px] text-[#E04438] font-semibold" role="alert">
                      {formError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>

          {/* Barra Inferior Copyright */}
          <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
            <div>
              © 2026 Gobierno Autónomo Municipal de Sucre · Tarify OS · Ingeniería Ecotraffic.
            </div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={onOpenLogin}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Acceso RBAC
              </button>
              <button
                type="button"
                onClick={onOpenSimulator}
                className="hover:text-[#E5A918] transition-colors cursor-pointer"
              >
                Simulador COV
              </button>
              <a className="hover:text-white transition-colors" href="#normativa">
                R.M. 048/2026
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

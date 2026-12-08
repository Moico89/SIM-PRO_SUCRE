'use client';

import React, { useState } from 'react';
import GamsHeader from './landing/GamsHeader';
import GamsHero from './landing/GamsHero';
import GamsFeaturesAndShowcase from './landing/GamsFeaturesAndShowcase';
import GamsGovernanceAndFooter from './landing/GamsGovernanceAndFooter';
import type { NavSectionId } from './landing/gamsData';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenDemo?: () => void;
}

export default function LandingPage({ onOpenLogin, onOpenDemo }: LandingPageProps) {
  const handleDemoClick = onOpenDemo || onOpenLogin;
  const [activeNav, setActiveNav] = useState<NavSectionId>('inicio');

  return (
    <div className="bg-slate-50 text-slate-800 font-sans antialiased selection:bg-[#E04438] selection:text-white min-h-screen flex flex-col scroll-smooth">
      <GamsHeader
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        onOpenLogin={onOpenLogin}
        onOpenSimulator={handleDemoClick}
      />

      <main className="flex-1">
        <GamsHero
          onOpenLogin={onOpenLogin}
          onOpenSimulator={handleDemoClick}
        />

        <GamsFeaturesAndShowcase
          onOpenLogin={onOpenLogin}
          onOpenSimulator={handleDemoClick}
        />

        <GamsGovernanceAndFooter
          onOpenLogin={onOpenLogin}
          onOpenSimulator={handleDemoClick}
        />
      </main>
    </div>
  );
}

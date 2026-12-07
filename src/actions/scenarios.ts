'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import type { ScenarioConfig } from '@/types/scenario';
import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';

const SCENARIOS_FILE = path.join(process.cwd(), 'data', 'scenarios.json');

import { OFFICIAL_SCENARIOS } from '@/data/officialScenarios';


function readServerFileScenarios(): ScenarioConfig[] {
  try {
    if (!fs.existsSync(SCENARIOS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(SCENARIOS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeServerFileScenarios(scenarios: ScenarioConfig[]) {
  try {
    const dir = path.dirname(SCENARIOS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(SCENARIOS_FILE, JSON.stringify(scenarios, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error escribiendo escenarios en servidor:', err);
  }
}

export async function getSharedScenarios(): Promise<ScenarioConfig[]> {
  const customFromFile = readServerFileScenarios();
  
  // Intentar leer también de Supabase si está disponible (con timeout rápido de 1.5s)
  let customFromDb: ScenarioConfig[] = [];
  try {
    const supabase = createClient();
    const { data } = await Promise.race([
      Promise.resolve(supabase.from('negotiation_scenarios').select('*')),
      new Promise<{ data: null }>((resolve) => setTimeout(() => resolve({ data: null }), 1500)),
    ]);
    if (data && data.length > 0) {
      interface DbScenarioRow {
        id: string;
        label: string;
        badge?: string;
        adult_fare: number | string;
        social_fares?: {
          adultos: number;
          adultosMayores: number;
          universitarios: number;
          colegiales: number;
          escolares: number;
          discapacidad: number;
        };
        demand_factor?: number | string;
        fuel_price_factor?: number | string;
        color?: string;
      }
      customFromDb = (data as unknown as DbScenarioRow[]).map((d) => ({
        id: d.id,
        label: d.label,
        badge: d.badge || '',
        adultFare: Number(d.adult_fare),
        socialFares: d.social_fares || {
          adultos: Number(d.adult_fare),
          adultosMayores: 3.0,
          universitarios: 2.0,
          colegiales: 1.0,
          escolares: 1.0,
          discapacidad: 0
        },
        demandFactor: Number(d.demand_factor || 1.0),
        fuelPriceFactor: Number(d.fuel_price_factor || 1.0),
        color: d.color || 'text-slate-800',
        isCustom: true
      }));
    }
  } catch {
    // Modo offline / sin tabla
  }

  // Mezclar: Oficiales + CustomFromFile + CustomFromDb sin duplicados
  const map = new Map<string, ScenarioConfig>();
  OFFICIAL_SCENARIOS.forEach(sc => map.set(sc.id, sc));
  customFromFile.forEach(sc => map.set(sc.id, sc));
  customFromDb.forEach(sc => map.set(sc.id, sc));

  return Array.from(map.values());
}

export async function saveSharedScenario(scenario: ScenarioConfig, _userEmail?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
    const existing = readServerFileScenarios();
    const idx = existing.findIndex(s => s.id === scenario.id);
    const updatedScenario: ScenarioConfig = {
      ...scenario,
      isCustom: true
    };

    if (idx >= 0) {
      existing[idx] = updatedScenario;
    } else {
      existing.push(updatedScenario);
    }

    writeServerFileScenarios(existing);

    const supabase = createClient();
    const { error: dbErr } = await supabase.from('negotiation_scenarios').upsert({
      id: scenario.id,
      label: scenario.label,
      badge: scenario.badge,
      adult_fare: scenario.adultFare,
      social_fares: scenario.socialFares,
      demand_factor: scenario.demandFactor,
      fuel_price_factor: scenario.fuelPriceFactor,
      created_by: auth.email,
      updated_at: new Date().toISOString()
    });

    if (dbErr) {
      logError('scenarios:saveSharedScenario:db', dbErr, { tenantId: auth.tenantId, scenarioId: scenario.id });
      return { success: false, error: `Error al persistir escenario: ${dbErr.message}` };
    }

    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('scenarios:saveSharedScenario:revalidate', revalErr);
    }

    return { success: true };
  } catch (err: unknown) {
    logError('scenarios:saveSharedScenario', err, { scenarioId: scenario.id });
    const msg = err instanceof Error ? err.message : 'Error al guardar escenario compartido.';
    return { success: false, error: msg };
  }
}

export async function deleteSharedScenario(scenarioId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
    const existing = readServerFileScenarios();
    const filtered = existing.filter(s => s.id !== scenarioId);
    writeServerFileScenarios(filtered);

    const supabase = createClient();
    const { error: dbErr } = await supabase.from('negotiation_scenarios').delete().eq('id', scenarioId);
    if (dbErr) {
      logError('scenarios:deleteSharedScenario:db', dbErr, { tenantId: auth.tenantId, scenarioId });
      return { success: false, error: `Error al eliminar escenario: ${dbErr.message}` };
    }

    try {
      revalidatePath('/');
    } catch (revalErr) {
      logError('scenarios:deleteSharedScenario:revalidate', revalErr);
    }

    return { success: true };
  } catch (err: unknown) {
    logError('scenarios:deleteSharedScenario', err, { scenarioId });
    const msg = err instanceof Error ? err.message : 'Error al eliminar escenario.';
    return { success: false, error: msg };
  }
}

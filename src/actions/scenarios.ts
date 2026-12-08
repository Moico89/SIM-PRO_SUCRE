'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import {
  isOfflineMode,
  getOfflineScenarios,
  saveOfflineScenario,
  deleteOfflineScenario,
  appendOfflineAuditLog,
} from '@/lib/storage/offline-store';
import type { ScenarioConfig } from '@/types/scenario';
import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { OFFICIAL_SCENARIOS } from '@/data/officialScenarios';

const SCENARIOS_FILE = path.join(process.cwd(), 'data', 'scenarios.json');

interface DbScenarioRow {
  id: string;
  label: string;
  badge?: string | null;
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
  color?: string | null;
  is_custom?: boolean;
  is_active?: boolean;
}

function readServerFileScenarios(): ScenarioConfig[] {
  try {
    if (!fs.existsSync(SCENARIOS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(SCENARIOS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    logError('scenarios:readServerFileScenarios', err);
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
    // En Vercel el filesystem es de solo lectura; se registra y continúa con Supabase
    logError('scenarios:writeServerFileScenarios', err);
  }
}

export async function getSharedScenarios(): Promise<ScenarioConfig[]> {
  if (isOfflineMode()) {
    return getOfflineScenarios();
  }

  const customFromFile = readServerFileScenarios();
  const inactiveOfficialIds = new Set<string>();
  const customFromDb: ScenarioConfig[] = [];

  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(supabase.from('negotiation_scenarios').select('*')),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);

    if (error) {
      logError('scenarios:getSharedScenarios:db', error);
    } else if (data && data.length > 0) {
      for (const d of data as unknown as DbScenarioRow[]) {
        if (d.is_active === false) {
          inactiveOfficialIds.add(d.id);
          continue;
        }
        customFromDb.push({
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
            discapacidad: 0,
          },
          demandFactor: Number(d.demand_factor || 1.0),
          fuelPriceFactor: Number(d.fuel_price_factor || 1.0),
          color: d.color || 'text-slate-800',
          isCustom: d.is_custom ?? true,
        });
      }
    }
  } catch (err) {
    logError('scenarios:getSharedScenarios:unexpected', err);
  }

  const map = new Map<string, ScenarioConfig>();
  OFFICIAL_SCENARIOS.forEach((sc) => {
    if (!inactiveOfficialIds.has(sc.id)) {
      map.set(sc.id, sc);
    }
  });
  customFromFile.forEach((sc) => {
    if (!inactiveOfficialIds.has(sc.id)) {
      map.set(sc.id, sc);
    }
  });
  customFromDb.forEach((sc) => map.set(sc.id, sc));

  return Array.from(map.values());
}

export async function saveSharedScenario(
  scenario: ScenarioConfig,
  _userEmail?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
    if (isOfflineMode()) {
      const isOfficial = OFFICIAL_SCENARIOS.some((o) => o.id === scenario.id);
      saveOfflineScenario({ ...scenario, isCustom: !isOfficial });
      appendOfflineAuditLog({
        session_id: 'a0000000-0000-0000-0000-000000000001',
        user_id: auth.userId,
        user_email: auth.email,
        user_role: auth.role,
        user_organization: auth.organization,
        action: 'EDICION_ESCENARIO',
        entity_name: 'negotiation_scenarios',
        entity_id: scenario.id,
        field_name: 'label',
        old_value: {},
        new_value: { label: scenario.label, adultFare: scenario.adultFare },
        justification: `Escenario guardado localmente por ${auth.email}`,
      });
      try {
        revalidatePath('/');
      } catch (revalErr) {
        logError('scenarios:saveSharedScenario:offlineRevalidate', revalErr);
      }
      return { success: true };
    }

    const existing = readServerFileScenarios();
    const idx = existing.findIndex((s) => s.id === scenario.id);
    const isOfficial = OFFICIAL_SCENARIOS.some((o) => o.id === scenario.id);
    const updatedScenario: ScenarioConfig = {
      ...scenario,
      isCustom: !isOfficial,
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
      badge: scenario.badge || '',
      adult_fare: scenario.adultFare,
      social_fares: scenario.socialFares,
      demand_factor: scenario.demandFactor,
      fuel_price_factor: scenario.fuelPriceFactor,
      color: scenario.color || 'text-slate-800',
      is_custom: !isOfficial,
      is_active: true,
      created_by: auth.email,
      updated_at: new Date().toISOString(),
    });

    if (dbErr) {
      logError('scenarios:saveSharedScenario:db', dbErr, {
        tenantId: auth.tenantId,
        scenarioId: scenario.id,
      });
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

export async function deleteSharedScenario(
  scenarioId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
    if (isOfflineMode()) {
      deleteOfflineScenario(scenarioId);
      appendOfflineAuditLog({
        session_id: 'a0000000-0000-0000-0000-000000000001',
        user_id: auth.userId,
        user_email: auth.email,
        user_role: auth.role,
        user_organization: auth.organization,
        action: 'DELETE',
        entity_name: 'negotiation_scenarios',
        entity_id: scenarioId,
        field_name: 'id',
        old_value: { id: scenarioId },
        new_value: { deleted: true },
        justification: `Escenario eliminado localmente por ${auth.email}`,
      });
      try {
        revalidatePath('/');
      } catch (revalErr) {
        logError('scenarios:deleteSharedScenario:offlineRevalidate', revalErr);
      }
      return { success: true };
    }

    const existing = readServerFileScenarios();
    const filtered = existing.filter((s) => s.id !== scenarioId);
    writeServerFileScenarios(filtered);

    const supabase = createClient();
    const officialMatch = OFFICIAL_SCENARIOS.find((o) => o.id === scenarioId);

    if (officialMatch) {
      // Soft-delete para evitar que la semilla oficial reaparezca tras recargar
      const { error: dbErr } = await supabase.from('negotiation_scenarios').upsert({
        id: officialMatch.id,
        label: officialMatch.label,
        badge: officialMatch.badge || '',
        adult_fare: officialMatch.adultFare,
        social_fares: officialMatch.socialFares,
        demand_factor: officialMatch.demandFactor,
        fuel_price_factor: officialMatch.fuelPriceFactor,
        color: officialMatch.color || 'text-slate-800',
        is_custom: false,
        is_active: false,
        created_by: auth.email,
        updated_at: new Date().toISOString(),
      });
      if (dbErr) {
        logError('scenarios:deleteSharedScenario:softDelete', dbErr, {
          tenantId: auth.tenantId,
          scenarioId,
        });
        return { success: false, error: `Error al eliminar escenario: ${dbErr.message}` };
      }
    } else {
      const { error: dbErr } = await supabase
        .from('negotiation_scenarios')
        .delete()
        .eq('id', scenarioId);
      if (dbErr) {
        logError('scenarios:deleteSharedScenario:db', dbErr, {
          tenantId: auth.tenantId,
          scenarioId,
        });
        return { success: false, error: `Error al eliminar escenario: ${dbErr.message}` };
      }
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

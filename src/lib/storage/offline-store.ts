import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { OFFICIAL_SCENARIOS } from '@/data/officialScenarios';
import maintenanceDiesel from '@/data/maintenanceItems.json';
import { logError } from '@/lib/logger';
import {
  DEFAULT_DATA_SOURCES,
  DEFAULT_FIXED_COST_VALUES,
  computeOtherFixedMonthly,
  isFixedCostSubconceptKey,
  normalizeSystemParameters,
} from '@/lib/parameters/fixed-costs';
import type {
  AuditLog,
  DataSourceMetadata,
  FareCategory,
  FuelType,
  MaintenanceItem,
  MaintenanceTemplate,
  Profile,
  SystemParameters,
  TransportMode,
  UserRole,
  VehicleType,
  VehicleTypeWithRelations,
} from '@/types/database';
import type { ScenarioConfig } from '@/types/scenario';

export function isOfflineMode(): boolean {
  return process.env.TARIFY_OFFLINE_MODE === 'true';
}

export function getOfflineDataDir(): string {
  if (process.env.TARIFY_DATA_DIR) {
    return process.env.TARIFY_DATA_DIR;
  }
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'TarifyOS-GAMS', 'data');
}

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeAtomicJson(filePath: string, data: unknown): void {
  ensureDir(path.dirname(filePath));
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonOrSeed<T>(fileName: string, seedFactory: () => T): T {
  const filePath = path.join(getOfflineDataDir(), fileName);
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw) as T;
    }
  } catch (err) {
    logError('offline-store:readJson', err, { fileName });
  }
  const initial = seedFactory();
  try {
    writeAtomicJson(filePath, initial);
  } catch (err) {
    logError('offline-store:writeSeed', err, { fileName });
  }
  return initial;
}

// ─── Semillas Base Oficiales Sucre (Bs. 17,95/l) ──────────────────────────────

const DEFAULT_SESSION_ID = 'a0000000-0000-0000-0000-000000000001';
const DEFAULT_ORG_ID = '0140e25f-10f6-4099-a778-b42d9d191c06';

function seedParameters(): SystemParameters {
  const now = new Date().toISOString();
  return {
    id: 'b0000000-0000-0000-0000-000000000001',
    session_id: DEFAULT_SESSION_ID,
    fleet_active: 987.0,
    km_network_day: 82475.0,
    demand_network_day: 265569.0,
    operating_days_month: 26,
    turns_day: 3.0,
    fuel_efficiency_km_l: 5.5,
    idle_congestion_factor: 0.15,
    fuel_price_bs_l: 17.95,
    driver_salary_bs: 3300.0,
    labor_charges_factor: 0.0833333333,
    maintenance_monthly_bs: 2840.17,
    maintenance_var_share: 0.2513736712,
    maintenance_fixed_share: 0.7486263288,
    other_fixed_monthly_bs: 720.42,
    soat_monthly_bs: DEFAULT_FIXED_COST_VALUES.soat_monthly_bs,
    municipal_tax_monthly_bs: DEFAULT_FIXED_COST_VALUES.municipal_tax_monthly_bs,
    itv_monthly_bs: DEFAULT_FIXED_COST_VALUES.itv_monthly_bs,
    union_fee_monthly_bs: DEFAULT_FIXED_COST_VALUES.union_fee_monthly_bs,
    daily_roll_bs: DEFAULT_FIXED_COST_VALUES.daily_roll_bs,
    operating_card_monthly_bs: DEFAULT_FIXED_COST_VALUES.operating_card_monthly_bs,
    third_party_insurance_monthly_bs: DEFAULT_FIXED_COST_VALUES.third_party_insurance_monthly_bs,
    replacement_reserve_monthly_bs: 0,
    data_sources: { ...DEFAULT_DATA_SOURCES },
    vehicle_replacement_value_bs: 198360.0,
    vehicle_residual_value_bs: 0.0,
    vehicle_useful_life_months: 120,
    capital_return_rate_annual: 0.11,
    threshold_laspeyres: 0.05,
    is_locked: false,
    version: 1,
    created_at: now,
    updated_at: now,
  };
}

function seedFares(): FareCategory[] {
  const now = new Date().toISOString();
  return [
    { id: '1', session_id: DEFAULT_SESSION_ID, name: 'Adultos', demand_share: 0.58, daily_trips: 154030, fare_current_bs: 4.5, fare_technical_bs: 3.4431, fare_social_1_bs: 3.8, fare_social_2_bs: 3.5, sort_order: 1, created_at: now, updated_at: now },
    { id: '2', session_id: DEFAULT_SESSION_ID, name: 'Adultos mayores', demand_share: 0.07, daily_trips: 18590, fare_current_bs: 3.5, fare_technical_bs: 2.678, fare_social_1_bs: 3.0, fare_social_2_bs: 2.5, sort_order: 2, created_at: now, updated_at: now },
    { id: '3', session_id: DEFAULT_SESSION_ID, name: 'Universitarios', demand_share: 0.18, daily_trips: 47802, fare_current_bs: 2.5, fare_technical_bs: 1.9128, fare_social_1_bs: 2.0, fare_social_2_bs: 2.0, sort_order: 3, created_at: now, updated_at: now },
    { id: '4', session_id: DEFAULT_SESSION_ID, name: 'Colegiales', demand_share: 0.1, daily_trips: 26557, fare_current_bs: 1.5, fare_technical_bs: 1.1477, fare_social_1_bs: 1.5, fare_social_2_bs: 1.5, sort_order: 4, created_at: now, updated_at: now },
    { id: '5', session_id: DEFAULT_SESSION_ID, name: 'Escolares', demand_share: 0.05, daily_trips: 13278, fare_current_bs: 1.0, fare_technical_bs: 0.7651, fare_social_1_bs: 1.0, fare_social_2_bs: 1.5, sort_order: 5, created_at: now, updated_at: now },
    { id: '6', session_id: DEFAULT_SESSION_ID, name: 'Discapacidad / menores de 5', demand_share: 0.02, daily_trips: 5311, fare_current_bs: 0.0, fare_technical_bs: 0.0, fare_social_1_bs: 0.0, fare_social_2_bs: 0.0, sort_order: 6, created_at: now, updated_at: now },
  ];
}

interface OfflineScenarioRecord extends ScenarioConfig {
  is_active?: boolean;
}

function seedScenarios(): OfflineScenarioRecord[] {
  return OFFICIAL_SCENARIOS.map((s) => ({ ...s, is_active: true }));
}

interface OfflineFleetStore {
  fuelTypes: FuelType[];
  transportModes: TransportMode[];
  vehicleTypes: VehicleType[];
  maintenanceTemplates: MaintenanceTemplate[];
  maintenanceItems: MaintenanceItem[];
}

function seedFleetStore(): OfflineFleetStore {
  const now = new Date().toISOString();
  const fuelTypes: FuelType[] = [
    { id: 'fuel-diesel', code: 'diesel', name: 'Diésel Oil', unit: 'litros', energy_density_mj_per_unit: 35.8, co2_emission_factor: 2.68, is_active: true, created_at: now },
    { id: 'fuel-gasoline', code: 'gasoline', name: 'Gasolina Especial', unit: 'litros', energy_density_mj_per_unit: 32.2, co2_emission_factor: 2.31, is_active: true, created_at: now },
    { id: 'fuel-gnv', code: 'gnv', name: 'Gas Natural Vehicular', unit: 'm³', energy_density_mj_per_unit: 38.0, co2_emission_factor: 1.88, is_active: true, created_at: now },
    { id: 'fuel-electric', code: 'electric', name: 'Electricidad', unit: 'kWh', energy_density_mj_per_unit: 3.6, co2_emission_factor: 0.45, is_active: true, created_at: now },
  ];
  const transportModes: TransportMode[] = [
    { id: 'mode-microbus', organization_id: DEFAULT_ORG_ID, code: 'microbus_urbano', name: 'Microbús Urbano Tradicional', default_capacity_seated: 25, default_capacity_standing: 10, is_active: true, created_at: now },
    { id: 'mode-minibus', organization_id: DEFAULT_ORG_ID, code: 'minibus', name: 'Minibús', default_capacity_seated: 15, default_capacity_standing: 0, is_active: true, created_at: now },
  ];
  const vehicleTypes: VehicleType[] = [
    {
      id: 'veh-nissan-civilian',
      organization_id: DEFAULT_ORG_ID,
      transport_mode_id: 'mode-microbus',
      fuel_type_id: 'fuel-diesel',
      brand: 'Nissan',
      model: 'Civilian',
      year_range: '2005-2018',
      capacity_seated: 25,
      capacity_standing: 10,
      fuel_efficiency: 5.5,
      idle_congestion_factor: 0.15,
      replacement_value: 198360,
      residual_value: 0,
      useful_life_months: 120,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];
  const tplId = 'tpl-nissan-civilian';
  const maintenanceTemplates: MaintenanceTemplate[] = [
    {
      id: tplId,
      organization_id: DEFAULT_ORG_ID,
      vehicle_type_id: 'veh-nissan-civilian',
      name: 'Plantilla Oficial 52 Ítems Nissan Civilian',
      total_annual_cost: 34082.0,
      total_monthly_cost: 2840.17,
      variable_share: 0.2513736712,
      fixed_share: 0.7486263288,
      is_locked: false,
      created_at: now,
      updated_at: now,
    },
  ];
  const rawItems = Array.isArray(maintenanceDiesel) ? maintenanceDiesel : [];
  const maintenanceItems: MaintenanceItem[] = rawItems.map((it: Record<string, unknown>, idx: number) => {
    const freqYears = Number(it.frequencyYears ?? 1);
    const freqPerYear = freqYears > 0 ? Number((1 / freqYears).toFixed(4)) : 1;
    return {
      id: `mitem-${idx + 1}`,
      template_id: tplId,
      category: String(it.condition || it.category || 'C'),
      item_name: String(it.name || it.item || it.item_name || `Ítem ${idx + 1}`),
      unit_cost: Number(it.totalUnitCost ?? it.unitCost ?? it.unit_cost ?? 0),
      frequency_per_year: Number(it.frequency_per_year ?? freqPerYear),
      sort_order: idx,
      notes: typeof it.observations === 'string' ? it.observations : undefined,
      created_at: now,
    };
  });

  return { fuelTypes, transportModes, vehicleTypes, maintenanceTemplates, maintenanceItems };
}

// ─── Parámetros & Tarifas ─────────────────────────────────────────────────────

export function getOfflineParameters(): SystemParameters {
  const raw = readJsonOrSeed('parameters.json', seedParameters);
  return normalizeSystemParameters(raw);
}

export function updateOfflineParameter(
  field: keyof SystemParameters,
  value: number,
  sourceMeta?: Partial<DataSourceMetadata>
): SystemParameters {
  const current = getOfflineParameters();
  const now = new Date().toISOString();
  const merged: SystemParameters = {
    ...current,
    [field]: value,
  };

  if (isFixedCostSubconceptKey(String(field)) || field === 'operating_days_month') {
    merged.other_fixed_monthly_bs = computeOtherFixedMonthly(merged);
  }

  const prevSources = current.data_sources ?? { ...DEFAULT_DATA_SOURCES };
  const existingSource = prevSources[String(field)] ?? DEFAULT_DATA_SOURCES[String(field)];
  const nextSource: DataSourceMetadata = {
    source_name:
      sourceMeta?.source_name?.trim() || existingSource?.source_name || 'No registrado',
    source_date:
      sourceMeta?.source_date?.trim() || now.slice(0, 10),
    source_responsible:
      sourceMeta?.source_responsible?.trim() ||
      existingSource?.source_responsible ||
      'No registrado',
    updated_by: sourceMeta?.updated_by?.trim() || 'No registrado',
    updated_at: now,
  };

  const updated: SystemParameters = {
    ...merged,
    data_sources: {
      ...prevSources,
      [String(field)]: nextSource,
    },
    version: (current.version || 1) + 1,
    updated_at: now,
  };
  writeAtomicJson(path.join(getOfflineDataDir(), 'parameters.json'), updated);
  return updated;
}

export function getOfflineFares(): FareCategory[] {
  return readJsonOrSeed('fares.json', seedFares);
}

// ─── Escenarios ───────────────────────────────────────────────────────────────

export function getOfflineScenarios(): ScenarioConfig[] {
  const list = readJsonOrSeed<OfflineScenarioRecord[]>('scenarios.json', seedScenarios);
  return list
    .filter((s) => s.is_active !== false)
    .map(({ is_active: _active, ...rest }) => rest);
}

export function saveOfflineScenario(scenario: ScenarioConfig): void {
  const list = readJsonOrSeed<OfflineScenarioRecord[]>('scenarios.json', seedScenarios);
  const idx = list.findIndex((s) => s.id === scenario.id);
  const record: OfflineScenarioRecord = { ...scenario, is_active: true };
  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.push(record);
  }
  writeAtomicJson(path.join(getOfflineDataDir(), 'scenarios.json'), list);
}

export function deleteOfflineScenario(scenarioId: string): void {
  const list = readJsonOrSeed<OfflineScenarioRecord[]>('scenarios.json', seedScenarios);
  const isOfficial = OFFICIAL_SCENARIOS.some((o) => o.id === scenarioId);
  const next = isOfficial
    ? list.map((s) => (s.id === scenarioId ? { ...s, is_active: false } : s))
    : list.filter((s) => s.id !== scenarioId);
  writeAtomicJson(path.join(getOfflineDataDir(), 'scenarios.json'), next);
}

// ─── Bitácora Inmutable SHA-256 (JSONL append-only) ───────────────────────────

interface OfflineAuditRecord extends AuditLog {
  prev_hash: string;
  row_hash: string;
}

export function getOfflineAuditLogs(limit = 50): AuditLog[] {
  const filePath = path.join(getOfflineDataDir(), 'audit_logs.jsonl');
  try {
    if (!fs.existsSync(filePath)) return [];
    const lines = fs
      .readFileSync(filePath, 'utf-8')
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    const parsed = lines.map((l) => JSON.parse(l) as AuditLog);
    return parsed.reverse().slice(0, limit);
  } catch (err) {
    logError('offline-store:getAuditLogs', err);
    return [];
  }
}

export function appendOfflineAuditLog(
  entry: Omit<AuditLog, 'id' | 'created_at'>
): AuditLog {
  const filePath = path.join(getOfflineDataDir(), 'audit_logs.jsonl');
  ensureDir(path.dirname(filePath));

  let prevHash = 'GENESIS_00000000000000000000000000000000';
  try {
    if (fs.existsSync(filePath)) {
      const lines = fs
        .readFileSync(filePath, 'utf-8')
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0);
      if (lines.length > 0) {
        const last = JSON.parse(lines[lines.length - 1]) as OfflineAuditRecord;
        if (last.row_hash) prevHash = last.row_hash;
      }
    }
  } catch (err) {
    logError('offline-store:readLastHash', err);
  }

  const createdAt = new Date().toISOString();
  const id = crypto.randomUUID();
  const payload = {
    id,
    ...entry,
    created_at: createdAt,
    prev_hash: prevHash,
  };
  const rowHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');

  const record: OfflineAuditRecord = { ...payload, row_hash: rowHash };
  fs.appendFileSync(filePath, JSON.stringify(record) + '\n', 'utf-8');
  return record;
}

// ─── Usuarios Locales (scrypt + salt, cero contraseñas en texto plano) ────────

interface OfflineUserRecord extends Profile {
  password_salt: string;
  password_hash: string;
}

function hashPasswordScrypt(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPasswordScrypt(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readOfflineUserRecords(): OfflineUserRecord[] {
  return readJsonOrSeed<OfflineUserRecord[]>('users.json', () => []);
}

export function offlineNeedsInitialSetup(): boolean {
  return readOfflineUserRecords().length === 0;
}

export function setupInitialOfflineSuperAdmin(input: {
  email: string;
  password: string;
  fullName: string;
  organization?: string;
}): Profile {
  const existing = readOfflineUserRecords();
  if (existing.length > 0) {
    throw new Error('La cuenta SuperAdmin local ya fue inicializada.');
  }
  return createOfflineUser({
    email: input.email,
    password: input.password,
    fullName: input.fullName,
    organization: input.organization || 'GAM Sucre / Ecotraffic',
    tenantId: 'tenant-gams-sucre',
    role: 'superadmin',
  });
}

export function createOfflineUser(input: {
  email: string;
  password: string;
  fullName: string;
  organization: string;
  tenantId?: string;
  role: UserRole;
}): Profile {
  const users = readOfflineUserRecords();
  const emailClean = input.email.toLowerCase().trim();
  if (users.some((u) => u.email.toLowerCase() === emailClean)) {
    throw new Error(`El usuario '${emailClean}' ya existe en el directorio local.`);
  }
  const now = new Date().toISOString();
  const { salt, hash } = hashPasswordScrypt(input.password);
  const record: OfflineUserRecord = {
    id: `usr-${crypto.randomUUID()}`,
    tenant_id: input.tenantId || 'tenant-gams-sucre',
    email: emailClean,
    full_name: input.fullName.trim(),
    organization: input.organization.trim(),
    role: input.role,
    is_active: true,
    created_at: now,
    updated_at: now,
    password_salt: salt,
    password_hash: hash,
  };
  writeAtomicJson(path.join(getOfflineDataDir(), 'users.json'), [record, ...users]);
  const { password_salt: _s, password_hash: _h, ...profile } = record;
  return profile;
}

export function verifyOfflineCredentials(email: string, password: string): Profile | null {
  const users = readOfflineUserRecords();
  const emailClean = email.toLowerCase().trim();
  const found = users.find((u) => u.email.toLowerCase() === emailClean);
  if (!found || found.is_active === false) return null;
  if (!verifyPasswordScrypt(password, found.password_salt, found.password_hash)) {
    return null;
  }
  const { password_salt: _s, password_hash: _h, ...profile } = found;
  return profile;
}

export function getOfflineProfileById(userId: string): Profile | null {
  const users = readOfflineUserRecords();
  const found = users.find((u) => u.id === userId);
  if (!found) return null;
  const { password_salt: _s, password_hash: _h, ...profile } = found;
  return profile;
}

export function getAllOfflineUsers(): Profile[] {
  return readOfflineUserRecords().map(({ password_salt: _s, password_hash: _h, ...profile }) => profile);
}

export function updateOfflineUser(input: {
  userId: string;
  email?: string;
  fullName?: string;
  organization?: string;
  role?: UserRole;
  tenantId?: string;
  isActive?: boolean;
  password?: string;
}): Profile {
  const users = readOfflineUserRecords();
  const idx = users.findIndex((u) => u.id === input.userId);
  if (idx < 0) throw new Error('Usuario no encontrado.');

  const current = users[idx];
  const passData = input.password ? hashPasswordScrypt(input.password) : null;
  const updated: OfflineUserRecord = {
    ...current,
    email: input.email ? input.email.toLowerCase().trim() : current.email,
    full_name: input.fullName ? input.fullName.trim() : current.full_name,
    organization: input.organization ? input.organization.trim() : current.organization,
    role: input.role ?? current.role,
    tenant_id: input.tenantId ?? current.tenant_id,
    is_active: input.isActive ?? current.is_active,
    updated_at: new Date().toISOString(),
    ...(passData ? { password_salt: passData.salt, password_hash: passData.hash } : {}),
  };

  users[idx] = updated;
  writeAtomicJson(path.join(getOfflineDataDir(), 'users.json'), users);
  const { password_salt: _s, password_hash: _h, ...profile } = updated;
  return profile;
}

export function deleteOfflineUser(userId: string): void {
  const users = readOfflineUserRecords();
  const next = users.filter((u) => u.id !== userId);
  writeAtomicJson(path.join(getOfflineDataDir(), 'users.json'), next);
}

// ─── Flota & Mantenimiento Local ──────────────────────────────────────────────

export function getOfflineFleetStore(): OfflineFleetStore {
  return readJsonOrSeed('fleet_maintenance.json', seedFleetStore);
}

export function saveOfflineFleetStore(store: OfflineFleetStore): void {
  writeAtomicJson(path.join(getOfflineDataDir(), 'fleet_maintenance.json'), store);
}

export function getOfflineVehicleTypesWithRelations(organizationId: string): VehicleTypeWithRelations[] {
  const store = getOfflineFleetStore();
  return store.vehicleTypes
    .filter((v) => v.organization_id === organizationId || organizationId === DEFAULT_ORG_ID)
    .map((v) => {
      const mode = store.transportModes.find((m) => m.id === v.transport_mode_id);
      const fuel = store.fuelTypes.find((f) => f.id === v.fuel_type_id);
      return {
        ...v,
        transport_modes: mode ? { id: mode.id, code: mode.code, name: mode.name } : undefined,
        fuel_types: fuel ? { id: fuel.id, code: fuel.code, name: fuel.name, unit: fuel.unit } : undefined,
      };
    });
}

'use server';

import crypto from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import {
  isOfflineMode,
  getOfflineFleetStore,
  saveOfflineFleetStore,
  getOfflineVehicleTypesWithRelations,
} from '@/lib/storage/offline-store';
import type { VehicleType } from '@/types/database';

export async function getFuelTypes() {
  if (isOfflineMode()) {
    return [...getOfflineFleetStore().fuelTypes].sort((a, b) => a.name.localeCompare(b.name));
  }
  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(supabase.from('fuel_types').select('*').order('name')),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);
    if (error || !data) {
      if (error) logError('fleet:getFuelTypes', error);
      return [];
    }
    return data;
  } catch (err) {
    logError('fleet:getFuelTypes', err);
    return [];
  }
}

export async function getTransportModes(organizationId: string) {
  if (isOfflineMode()) {
    return getOfflineFleetStore()
      .transportModes.filter(
        (m) => m.organization_id === organizationId || organizationId === '0140e25f-10f6-4099-a778-b42d9d191c06'
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(
        supabase
          .from('transport_modes')
          .select('*')
          .eq('organization_id', organizationId)
          .order('name')
      ),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);
    if (error || !data) {
      if (error) logError('fleet:getTransportModes', error, { organizationId });
      return [];
    }
    return data;
  } catch (err) {
    logError('fleet:getTransportModes', err, { organizationId });
    return [];
  }
}

export async function getVehicleTypes(organizationId: string) {
  if (isOfflineMode()) {
    return getOfflineVehicleTypesWithRelations(organizationId).sort((a, b) =>
      a.brand.localeCompare(b.brand)
    );
  }
  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(
        supabase
          .from('vehicle_types')
          .select(`
            *,
            transport_modes (name),
            fuel_types (name, unit)
          `)
          .eq('organization_id', organizationId)
          .order('brand')
      ),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);
    if (error || !data) {
      if (error) logError('fleet:getVehicleTypes', error, { organizationId });
      return [];
    }
    return data;
  } catch (err) {
    logError('fleet:getVehicleTypes', err, { organizationId });
    return [];
  }
}

export async function createVehicleType(
  vehicleData: Omit<VehicleType, 'id' | 'created_at' | 'updated_at'>
) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  if (isOfflineMode()) {
    const store = getOfflineFleetStore();
    const now = new Date().toISOString();
    const created: VehicleType = {
      ...vehicleData,
      id: `veh-${crypto.randomUUID()}`,
      created_at: now,
      updated_at: now,
    };
    store.vehicleTypes.push(created);
    saveOfflineFleetStore(store);
    return created;
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from('vehicle_types')
    .insert([vehicleData])
    .select()
    .single();

  if (error) {
    logError('fleet:createVehicleType', error);
    throw new Error(error.message);
  }
  return data as VehicleType;
}

export async function updateVehicleType(
  id: string,
  vehicleData: Partial<Omit<VehicleType, 'id' | 'created_at' | 'updated_at'>>
) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  if (isOfflineMode()) {
    const store = getOfflineFleetStore();
    const idx = store.vehicleTypes.findIndex((v) => v.id === id);
    if (idx < 0) throw new Error('Vehículo no encontrado en almacén local.');
    const updated: VehicleType = {
      ...store.vehicleTypes[idx],
      ...vehicleData,
      updated_at: new Date().toISOString(),
    };
    store.vehicleTypes[idx] = updated;
    saveOfflineFleetStore(store);
    return updated;
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from('vehicle_types')
    .update(vehicleData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    logError('fleet:updateVehicleType', error, { id });
    throw new Error(error.message);
  }
  return data as VehicleType;
}

export async function toggleVehicleActive(id: string, is_active: boolean) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  if (isOfflineMode()) {
    const store = getOfflineFleetStore();
    const idx = store.vehicleTypes.findIndex((v) => v.id === id);
    if (idx < 0) throw new Error('Vehículo no encontrado en almacén local.');
    store.vehicleTypes[idx] = {
      ...store.vehicleTypes[idx],
      is_active,
      updated_at: new Date().toISOString(),
    };
    saveOfflineFleetStore(store);
    return store.vehicleTypes[idx];
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from('vehicle_types')
    .update({ is_active })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    logError('fleet:toggleVehicleActive', error, { id });
    throw new Error(error.message);
  }
  return data;
}

export async function deleteVehicleType(id: string) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  if (isOfflineMode()) {
    const store = getOfflineFleetStore();
    store.vehicleTypes = store.vehicleTypes.filter((v) => v.id !== id);
    saveOfflineFleetStore(store);
    return true;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from('vehicle_types')
    .delete()
    .eq('id', id);

  if (error) {
    logError('fleet:deleteVehicleType', error, { id });
    throw new Error(error.message);
  }
  return true;
}

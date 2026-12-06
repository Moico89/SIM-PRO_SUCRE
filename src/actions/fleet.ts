'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import type { VehicleType } from '@/types/database';

export async function getFuelTypes() {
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

'use server';

import { createClient } from '@/lib/supabase/server';
import { isOfflineMode, getOfflineFleetStore, getOfflineVehicleTypesWithRelations } from '@/lib/storage/offline-store';
import type { Organization } from '@/types/database';

const OFFLINE_SUCRE_ORG: Organization = {
  id: '0140e25f-10f6-4099-a778-b42d9d191c06',
  name: 'GAM Sucre (Modo Local Autónomo)',
  short_name: 'GAM Sucre',
  slug: 'sucre',
  country: 'BO',
  city: 'Sucre',
  currency_code: 'BOB',
  currency_symbol: 'Bs.',
  timezone: 'America/La_Paz',
  is_active: true,
  settings: { offline_mode: true },
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

export async function getOrganizations(): Promise<Organization[]> {
  if (isOfflineMode()) {
    return [OFFLINE_SUCRE_ORG];
  }
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('is_active', true)
      .order('name');
      
    if (error) {
      console.error('Error fetching organizations:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('Error in getOrganizations:', err);
    return [];
  }
}

export async function getOrganizationBySlug(slug: string): Promise<Organization | null> {
  if (isOfflineMode()) {
    return slug === 'sucre' ? OFFLINE_SUCRE_ORG : null;
  }
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('slug', slug)
      .single();
      
    if (error) return null;
    return data;
  } catch (err) {
    console.error('Error in getOrganizationBySlug:', err);
    return null;
  }
}

export async function getOrganizationVehicleTypes(organizationId: string) {
  if (isOfflineMode()) {
    const fleet = getOfflineFleetStore();
    return getOfflineVehicleTypesWithRelations(organizationId)
      .filter((v) => v.is_active)
      .map((v) => ({
        ...v,
        transport_modes: fleet.transportModes.find((m) => m.id === v.transport_mode_id) || null,
        fuel_types: fleet.fuelTypes.find((f) => f.id === v.fuel_type_id) || null,
      }));
  }
  try {
    const supabase = createClient();
    
    // We fetch the vehicle types along with their transport mode and fuel type
    // Since Supabase returns nested objects for foreign keys, we structure the query
    const { data, error } = await supabase
      .from('vehicle_types')
      .select(`
        *,
        transport_modes (*),
        fuel_types (*)
      `)
      .eq('organization_id', organizationId)
      .eq('is_active', true);
      
    if (error) {
      console.error('Error fetching vehicle types:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('Error in getOrganizationVehicleTypes:', err);
    return [];
  }
}

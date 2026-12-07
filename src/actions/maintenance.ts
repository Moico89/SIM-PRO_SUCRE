'use server';

import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guard';
import { logError } from '@/lib/logger';
import { revalidatePath } from 'next/cache';
import type { MaintenanceTemplate, MaintenanceItem } from '@/types/database';

export async function getTemplatesByOrg(orgId: string) {
  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(
        supabase
          .from('maintenance_templates')
          .select(`
            *,
            vehicle_types (
              brand, model, capacity_seated, capacity_standing
            )
          `)
          .eq('organization_id', orgId)
      ),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);
    if (error || !data) {
      if (error) logError('maintenance:getTemplatesByOrg', error, { orgId });
      return [];
    }
    return data;
  } catch (err) {
    logError('maintenance:getTemplatesByOrg', err, { orgId });
    return [];
  }
}

export async function getItemsByTemplate(templateId: string) {
  try {
    const supabase = createClient();
    const { data, error } = await Promise.race([
      Promise.resolve(
        supabase
          .from('maintenance_items')
          .select('*')
          .eq('template_id', templateId)
          .order('category', { ascending: true })
          .order('sort_order', { ascending: true })
      ),
      new Promise<{ data: null; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: null, error: new Error('TIMEOUT') }), 1500)
      ),
    ]);
    if (error || !data) {
      if (error) logError('maintenance:getItemsByTemplate', error, { templateId });
      return [];
    }
    return data;
  } catch (err) {
    logError('maintenance:getItemsByTemplate', err, { templateId });
    return [];
  }
}

export async function createTemplate(
  templateData: Omit<MaintenanceTemplate, 'id' | 'created_at' | 'updated_at'>
) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  const supabase = createClient();
  const { data, error } = await supabase
    .from('maintenance_templates')
    .insert([templateData])
    .select()
    .single();

  if (error) {
    logError('maintenance:createTemplate', error);
    throw new Error(error.message);
  }
  revalidatePath('/admin/mantenimiento');
  revalidatePath('/');
  return data as MaintenanceTemplate;
}

export async function saveMaintenanceItems(
  templateId: string,
  items: Omit<MaintenanceItem, 'id' | 'created_at'>[]
) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  const supabase = createClient();

  const { error: delError } = await supabase
    .from('maintenance_items')
    .delete()
    .eq('template_id', templateId);

  if (delError) {
    logError('maintenance:saveMaintenanceItems:delete', delError, { templateId });
    throw new Error(delError.message);
  }

  if (items.length === 0) return true;

  const insertData = items.map((item, index) => ({
    ...item,
    template_id: templateId,
    sort_order: index,
  }));

  const { error: insError } = await supabase.from('maintenance_items').insert(insertData);

  if (insError) {
    logError('maintenance:saveMaintenanceItems:insert', insError, { templateId });
    throw new Error(insError.message);
  }
  return true;
}

export async function updateTemplateTotals(
  templateId: string,
  totals: {
    total_annual_cost: number;
    total_monthly_cost: number;
    variable_share: number;
    fixed_share: number;
  }
) {
  await requireRole(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
  const supabase = createClient();

  const { error } = await supabase
    .from('maintenance_templates')
    .update(totals)
    .eq('id', templateId);

  if (error) {
    logError('maintenance:updateTemplateTotals', error, { templateId });
    throw new Error(error.message);
  }

  const { data: latestParam } = await supabase
    .from('system_parameters')
    .select('id, version')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (latestParam) {
    const { error: syncErr } = await supabase
      .from('system_parameters')
      .update({
        maintenance_monthly_bs: totals.total_monthly_cost,
        maintenance_var_share: totals.variable_share,
        maintenance_fixed_share: totals.fixed_share,
        version: latestParam.version + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', latestParam.id);

    if (syncErr) {
      logError('maintenance:updateTemplateTotals:syncParams', syncErr, { templateId });
    }
  }

  revalidatePath('/admin/mantenimiento');
  revalidatePath('/');
  return true;
}

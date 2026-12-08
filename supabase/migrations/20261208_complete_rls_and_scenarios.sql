-- ============================================================================
-- MIGRACIÓN INTEGRAL: TABLA negotiation_scenarios, POLÍTICAS RLS DE ESCRITURA
-- PARA FLOTA/MANTENIMIENTO/AUDITORÍA Y SEED OFICIAL DIÉSEL Bs. 20,57 (D.S. 5716)
-- ============================================================================

-- 1. Crear tabla public.negotiation_scenarios (faltante en schema cache)
CREATE TABLE IF NOT EXISTS public.negotiation_scenarios (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    badge TEXT DEFAULT '',
    adult_fare NUMERIC(8,4) NOT NULL,
    social_fares JSONB NOT NULL DEFAULT '{}'::jsonb,
    demand_factor NUMERIC(6,4) NOT NULL DEFAULT 1.0,
    fuel_price_factor NUMERIC(6,4) NOT NULL DEFAULT 1.0,
    color TEXT DEFAULT 'text-slate-800',
    is_custom BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.negotiation_scenarios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura de escenarios de concertación" ON public.negotiation_scenarios;
CREATE POLICY "Lectura de escenarios de concertación"
    ON public.negotiation_scenarios FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Roles autorizados gestionan escenarios" ON public.negotiation_scenarios;
CREATE POLICY "Roles autorizados gestionan escenarios"
    ON public.negotiation_scenarios FOR ALL TO authenticated
    USING (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'))
    WITH CHECK (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'));

-- Seed de escenarios oficiales calibrados a Diésel Bs. 20,57/l (solo si no existen)
INSERT INTO public.negotiation_scenarios (
    id, label, badge, adult_fare, social_fares, demand_factor, fuel_price_factor, color, is_custom, is_active, created_by
) VALUES
(
    'social1',
    'Social 1 (Bs. 4,00)',
    'RECOMENDADO',
    4.00,
    '{"adultos":4.00,"adultosMayores":3.00,"universitarios":2.00,"colegiales":1.00,"escolares":1.00,"discapacidad":0}'::jsonb,
    1.0, 1.0, 'text-emerald-700 font-extrabold', false, true, 'sistema@ecotraffic.com.bo'
),
(
    'social2',
    'Social 2 (Bs. 3,50)',
    'DÉFICIT',
    3.50,
    '{"adultos":3.50,"adultosMayores":2.50,"universitarios":2.00,"colegiales":1.50,"escolares":1.50,"discapacidad":0}'::jsonb,
    1.0, 1.0, 'text-rose-700 font-extrabold', false, true, 'sistema@ecotraffic.com.bo'
),
(
    'technical',
    'Técnica (Bs. 3,66)',
    'EQUILIBRIO',
    3.6615,
    '{"adultos":3.6615,"adultosMayores":2.8479,"universitarios":2.0342,"colegiales":1.2205,"escolares":0.8137,"discapacidad":0}'::jsonb,
    1.0, 1.0, 'text-blue-700', false, true, 'sistema@ecotraffic.com.bo'
),
(
    'current',
    'Vigente (Bs. 4,50)',
    '',
    4.50,
    '{"adultos":4.50,"adultosMayores":3.50,"universitarios":2.50,"colegiales":1.50,"escolares":1.00,"discapacidad":0}'::jsonb,
    1.0, 1.0, 'text-slate-700', false, true, 'sistema@ecotraffic.com.bo'
),
(
    'stress',
    'Estrés (-10% / +15%)',
    '',
    4.50,
    '{"adultos":4.50,"adultosMayores":3.50,"universitarios":2.50,"colegiales":1.50,"escolares":1.00,"discapacidad":0}'::jsonb,
    0.90, 1.15, 'text-amber-700', false, true, 'sistema@ecotraffic.com.bo'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Políticas RLS de escritura para /admin/flota y /admin/mantenimiento
DROP POLICY IF EXISTS "Roles autorizados gestionan transport_modes" ON public.transport_modes;
CREATE POLICY "Roles autorizados gestionan transport_modes"
    ON public.transport_modes FOR ALL TO authenticated
    USING (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'))
    WITH CHECK (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'));

DROP POLICY IF EXISTS "Roles autorizados gestionan vehicle_types" ON public.vehicle_types;
CREATE POLICY "Roles autorizados gestionan vehicle_types"
    ON public.vehicle_types FOR ALL TO authenticated
    USING (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'))
    WITH CHECK (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'));

DROP POLICY IF EXISTS "Roles autorizados gestionan maintenance_templates" ON public.maintenance_templates;
CREATE POLICY "Roles autorizados gestionan maintenance_templates"
    ON public.maintenance_templates FOR ALL TO authenticated
    USING (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'))
    WITH CHECK (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'));

DROP POLICY IF EXISTS "Roles autorizados gestionan maintenance_items" ON public.maintenance_items;
CREATE POLICY "Roles autorizados gestionan maintenance_items"
    ON public.maintenance_items FOR ALL TO authenticated
    USING (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'))
    WITH CHECK (public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic'));

-- 3. Asegurar INSERT en audit_logs para roles autenticados (usado en parameters.ts)
GRANT INSERT ON public.audit_logs TO authenticated;
DROP POLICY IF EXISTS "Inserción permitida en auditoría" ON public.audit_logs;
CREATE POLICY "Inserción permitida en auditoría"
    ON public.audit_logs FOR INSERT TO authenticated
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND public.get_current_user_role() IN ('superadmin', 'admin_municipal', 'consultor_ecotraffic')
    );

-- 4. Asegurar sesión y parámetros base en Supabase (si aún no fueron sembrados)
INSERT INTO public.negotiation_sessions (
    id, session_code, title, description, status, active_scenario
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'SUCRE-MESA-CONCERTACION-2026',
    'Mesa Técnica de Concertación Tarifaria del Transporte Urbano de Sucre',
    'Sesión oficial de deliberación técnica entre el GAM Sucre y los Sindicatos San Cristóbal y Sucre sobre la base de costos auditados v4.1',
    'en_negociacion',
    'social1'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.system_parameters (
    id, session_id, fleet_active, km_network_day, demand_network_day,
    operating_days_month, turns_day, fuel_efficiency_km_l, idle_congestion_factor,
    fuel_price_bs_l, driver_salary_bs, labor_charges_factor,
    maintenance_monthly_bs, maintenance_var_share, maintenance_fixed_share,
    other_fixed_monthly_bs, vehicle_replacement_value_bs, vehicle_residual_value_bs,
    vehicle_useful_life_months, capital_return_rate_annual, threshold_laspeyres, is_locked, version
) VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    987.0, 82475.0, 265569.0,
    26, 3.0, 5.50, 0.1500,
    20.57, 3300.0, 0.0833333333,
    2840.17, 0.2513736712, 0.7486263288,
    720.42, 198360.0, 0.0,
    120, 0.1100, 0.0500, false, 1
) ON CONFLICT (id) DO NOTHING;

-- 5. Refrescar caché de esquema de PostgREST
NOTIFY pgrst, 'reload schema';

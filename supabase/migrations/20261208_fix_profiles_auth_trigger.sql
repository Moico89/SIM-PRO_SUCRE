-- ============================================================================
-- FIX: Desbloquear creación de usuarios en Supabase Auth (on_auth_user_created)
-- Causa raíz: FORCE ROW LEVEL SECURITY en public.profiles bloqueaba el trigger
-- SECURITY DEFINER handle_new_user() cuando auth.uid() es NULL (Add User / SignUp).
-- ============================================================================

-- 1. Mantener RLS habilitado para anon/authenticated, pero sin FORCE sobre el owner (postgres)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;

-- 2. Reemplazar handle_new_user() con search_path explícito y manejo seguro de tipo/conflictos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    default_role public.user_role := 'observador_publico';
    default_org TEXT := 'Observador / Ciudadanía';
BEGIN
    IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
        BEGIN
            default_role := (NEW.raw_user_meta_data->>'role')::public.user_role;
        EXCEPTION WHEN OTHERS THEN
            default_role := 'observador_publico';
        END;
    END IF;

    IF NEW.raw_user_meta_data->>'organization' IS NOT NULL THEN
        default_org := NEW.raw_user_meta_data->>'organization';
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role, organization, is_active)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
        default_role,
        default_org,
        true
    )
    ON CONFLICT (id) DO UPDATE
    SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        updated_at = now();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

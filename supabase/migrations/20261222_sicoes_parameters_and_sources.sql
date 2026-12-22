-- Migración SICOES CM-291/26 (WO-2026-12-22-SICOES-01)
-- Añade subconceptos configurables de costos fijos, reserva de reposición separada
-- y metadatos de procedencia (fuente, fecha y responsable) en system_parameters.
-- Preserva exactamente los valores base calibrados (other_fixed_monthly_bs = 720.42).

ALTER TABLE public.system_parameters
  ADD COLUMN IF NOT EXISTS soat_monthly_bs NUMERIC(10,4) DEFAULT (445.0 / 12.0),
  ADD COLUMN IF NOT EXISTS municipal_tax_monthly_bs NUMERIC(10,4) DEFAULT (700.0 / 12.0),
  ADD COLUMN IF NOT EXISTS itv_monthly_bs NUMERIC(10,4) DEFAULT (30.0 / 12.0),
  ADD COLUMN IF NOT EXISTS union_fee_monthly_bs NUMERIC(10,4) DEFAULT 200.0,
  ADD COLUMN IF NOT EXISTS daily_roll_bs NUMERIC(10,4) DEFAULT 10.0,
  ADD COLUMN IF NOT EXISTS operating_card_monthly_bs NUMERIC(10,4) DEFAULT (150.0 / 12.0),
  ADD COLUMN IF NOT EXISTS third_party_insurance_monthly_bs NUMERIC(10,4) DEFAULT 150.0,
  ADD COLUMN IF NOT EXISTS replacement_reserve_monthly_bs NUMERIC(10,4) DEFAULT 0.0,
  ADD COLUMN IF NOT EXISTS data_sources JSONB DEFAULT '{}'::jsonb;

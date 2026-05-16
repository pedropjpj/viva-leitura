ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS price_monthly numeric NOT NULL DEFAULT 19.90,
  ADD COLUMN IF NOT EXISTS price_quarterly numeric NOT NULL DEFAULT 49.90,
  ADD COLUMN IF NOT EXISTS price_yearly numeric NOT NULL DEFAULT 179.90;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS plan text,
  ADD COLUMN IF NOT EXISTS mp_preapproval_id text;
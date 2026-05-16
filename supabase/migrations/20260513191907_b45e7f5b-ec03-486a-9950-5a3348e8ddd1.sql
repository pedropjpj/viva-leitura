-- Add passages array (list of bible references) to each plan day
ALTER TABLE public.reading_plan_days
  ADD COLUMN IF NOT EXISTS passages jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Backfill: convert existing single verse_reference into a one-item passages array
UPDATE public.reading_plan_days
SET passages = jsonb_build_array(jsonb_build_object('reference', verse_reference))
WHERE jsonb_array_length(passages) = 0
  AND verse_reference IS NOT NULL
  AND length(trim(verse_reference)) > 0;

-- Track which sections (devotional / passage indexes / prayer) the user finished within a day
ALTER TABLE public.user_reading_plans
  ADD COLUMN IF NOT EXISTS sections_done jsonb NOT NULL DEFAULT '{}'::jsonb;
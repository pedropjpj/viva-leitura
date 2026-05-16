ALTER TABLE public.reading_plan_days
  ADD COLUMN IF NOT EXISTS read_title text NOT NULL DEFAULT 'Leitura',
  ADD COLUMN IF NOT EXISTS read_html text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS devotional_title text NOT NULL DEFAULT 'Devocional',
  ADD COLUMN IF NOT EXISTS devotional_html text NOT NULL DEFAULT '';

-- Backfill: usa o "title" do dia como título inicial dos dois botões
UPDATE public.reading_plan_days
SET devotional_title = title,
    read_title = title
WHERE (devotional_title = 'Devocional' OR devotional_title = '')
  AND title IS NOT NULL AND length(title) > 0;

-- Backfill: converte o devocional em texto plano para HTML simples (parágrafos)
UPDATE public.reading_plan_days
SET devotional_html = '<p>' || replace(devotional, E'\n\n', '</p><p>') || '</p>'
WHERE (devotional_html IS NULL OR devotional_html = '')
  AND devotional IS NOT NULL AND length(devotional) > 0;

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS link_type text,
  ADD COLUMN IF NOT EXISTS link_id text,
  ADD COLUMN IF NOT EXISTS link_label text;

CREATE INDEX IF NOT EXISTS notes_user_context_idx ON public.notes(user_id, context);
CREATE INDEX IF NOT EXISTS notes_user_favorite_idx ON public.notes(user_id, is_favorite);

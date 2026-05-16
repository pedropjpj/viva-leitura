
CREATE TABLE public.bible_reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  book_abbr text NOT NULL,
  book_name text NOT NULL,
  chapter integer NOT NULL,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_abbr)
);

ALTER TABLE public.bible_reading_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "brh_own_all" ON public.bible_reading_history
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX bible_reading_history_user_recent_idx
  ON public.bible_reading_history (user_id, last_read_at DESC);

-- Add availability flags to books
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS available_offline boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS available_online boolean NOT NULL DEFAULT true;

-- Chapters table for structured eBooks
CREATE TABLE IF NOT EXISTS public.book_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  title text NOT NULL,
  content_html text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS book_chapters_book_idx ON public.book_chapters(book_id, display_order);

ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "chapters_admin_all" ON public.book_chapters
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "chapters_read_with_book" ON public.book_chapters
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.books b
    WHERE b.id = book_chapters.book_id
      AND b.is_active = true
      AND (
        b.is_exclusive = false
        OR has_role(auth.uid(), 'admin'::app_role)
        OR EXISTS (
          SELECT 1 FROM public.subscriptions s
          WHERE s.user_id = auth.uid()
            AND (s.status = 'active'::subscription_status
              OR (s.status = 'trial'::subscription_status AND s.trial_ends_at > now()))
        )
      )
  ));

CREATE TRIGGER book_chapters_set_updated_at
  BEFORE UPDATE ON public.book_chapters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Add current_chapter is already in reading_progress

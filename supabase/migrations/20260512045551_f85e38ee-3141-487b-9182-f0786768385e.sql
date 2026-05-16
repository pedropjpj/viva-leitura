CREATE TABLE public.exclusive_book_overrides (
  id text PRIMARY KEY,
  title text,
  author text,
  synopsis text,
  cover_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.exclusive_book_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exclusive_overrides_read_all"
  ON public.exclusive_book_overrides FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "exclusive_overrides_admin_all"
  ON public.exclusive_book_overrides FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_exclusive_overrides_updated_at
  BEFORE UPDATE ON public.exclusive_book_overrides
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
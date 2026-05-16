
CREATE EXTENSION IF NOT EXISTS unaccent;

ALTER TYPE favorite_type ADD VALUE IF NOT EXISTS 'hymn';

CREATE TABLE public.hymns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  lyrics TEXT NOT NULL,
  stanzas JSONB,
  search_text TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.hymns_set_search()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.search_text := lower(public.unaccent(coalesce(NEW.title,'') || ' ' || coalesce(NEW.lyrics,'')));
  RETURN NEW;
END;
$$;

CREATE TRIGGER hymns_search_text_trg
  BEFORE INSERT OR UPDATE OF title, lyrics ON public.hymns
  FOR EACH ROW EXECUTE FUNCTION public.hymns_set_search();

CREATE INDEX idx_hymns_number ON public.hymns(number);
CREATE INDEX idx_hymns_search ON public.hymns USING gin(to_tsvector('portuguese', coalesce(search_text,'')));

ALTER TABLE public.hymns ENABLE ROW LEVEL SECURITY;

CREATE POLICY hymns_read_active ON public.hymns
  FOR SELECT TO authenticated
  USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY hymns_admin_all ON public.hymns
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER hymns_set_updated_at
  BEFORE UPDATE ON public.hymns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

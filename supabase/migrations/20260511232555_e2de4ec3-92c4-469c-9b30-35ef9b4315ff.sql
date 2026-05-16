
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS public.bible_verses (
  id BIGSERIAL PRIMARY KEY,
  book_abbr TEXT NOT NULL,
  book_name TEXT NOT NULL,
  book_order INTEGER NOT NULL,
  testament TEXT NOT NULL CHECK (testament IN ('AT','NT')),
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,
  search_text TEXT,
  UNIQUE (book_abbr, chapter, verse)
);

CREATE OR REPLACE FUNCTION public.bible_verses_set_search()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.search_text := lower(public.unaccent(NEW.text));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bible_verses_search_trg ON public.bible_verses;
CREATE TRIGGER bible_verses_search_trg
BEFORE INSERT OR UPDATE ON public.bible_verses
FOR EACH ROW EXECUTE FUNCTION public.bible_verses_set_search();

CREATE INDEX IF NOT EXISTS bible_verses_search_trgm_idx
  ON public.bible_verses USING GIN (search_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS bible_verses_book_chap_idx
  ON public.bible_verses (book_abbr, chapter, verse);

ALTER TABLE public.bible_verses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bible_read_all" ON public.bible_verses
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "bible_admin_write" ON public.bible_verses
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Search RPC
CREATE OR REPLACE FUNCTION public.search_bible(q TEXT, lim INT DEFAULT 100)
RETURNS TABLE (
  id BIGINT,
  book_abbr TEXT,
  book_name TEXT,
  book_order INT,
  testament TEXT,
  chapter INT,
  verse INT,
  text TEXT
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.id, v.book_abbr, v.book_name, v.book_order, v.testament, v.chapter, v.verse, v.text
  FROM public.bible_verses v
  WHERE v.search_text ILIKE '%' || lower(public.unaccent(q)) || '%'
  ORDER BY v.book_order, v.chapter, v.verse
  LIMIT GREATEST(1, LEAST(lim, 500));
$$;

GRANT EXECUTE ON FUNCTION public.search_bible(TEXT, INT) TO authenticated;

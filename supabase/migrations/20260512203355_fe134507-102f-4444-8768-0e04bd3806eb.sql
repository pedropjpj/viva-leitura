
-- Categorias editáveis pelo admin + subcategorias
CREATE TABLE IF NOT EXISTS public.book_categories (
  slug text PRIMARY KEY,
  label text NOT NULL,
  icon text NOT NULL DEFAULT '📚',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  parent_slug text REFERENCES public.book_categories(slug) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.book_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categories_read_all" ON public.book_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "categories_admin_all" ON public.book_categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_book_categories_updated BEFORE UPDATE ON public.book_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed com categorias atuais
INSERT INTO public.book_categories (slug, label, icon, display_order) VALUES
  ('desenvolvimento_pessoal', 'Desenvolvimento Pessoal', '📈', 10),
  ('infantil', 'Infantil', '🧸', 20),
  ('romance', 'Romance', '💞', 30),
  ('educacao', 'Educação', '🎓', 40),
  ('negocios', 'Negócios', '💼', 50),
  ('jovens', 'Jovens', '🌟', 60),
  ('familia', 'Família', '🏡', 70),
  ('devocional', 'Devocional', '🕊️', 80),
  ('biblia', 'Bíblia', '📖', 90),
  ('exclusivo', 'Exclusivos', '✨', 100)
ON CONFLICT (slug) DO NOTHING;

-- Subcategorias da Infantil
INSERT INTO public.book_categories (slug, label, icon, display_order, parent_slug) VALUES
  ('infantil_educativos', 'Livros Educativos', '🎒', 1, 'infantil'),
  ('infantil_desenho', 'Livros em Desenho', '🎨', 2, 'infantil'),
  ('infantil_quadrinhos', 'Histórias em Quadrinhos', '💬', 3, 'infantil')
ON CONFLICT (slug) DO NOTHING;

-- Coluna de subcategoria nos books (livre)
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS subcategory_slug text;

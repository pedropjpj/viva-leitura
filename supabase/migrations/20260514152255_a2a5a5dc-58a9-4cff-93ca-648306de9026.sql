
CREATE TABLE IF NOT EXISTS public.sermons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  preacher text NOT NULL,
  theme text,
  category text,
  description text,
  youtube_url text NOT NULL,
  youtube_id text NOT NULL,
  cover_url text,
  duration_minutes integer,
  preached_at date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  is_featured boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sermons ENABLE ROW LEVEL SECURITY;

CREATE POLICY sermons_admin_all ON public.sermons FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(),'admin'::app_role));

CREATE POLICY sermons_read_published ON public.sermons FOR SELECT TO authenticated
  USING (status = 'published' OR public.has_role(auth.uid(),'admin'::app_role));

CREATE TRIGGER sermons_updated_at BEFORE UPDATE ON public.sermons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS sermons_status_idx ON public.sermons(status, display_order DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS public.sermon_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  sermon_id uuid NOT NULL REFERENCES public.sermons(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, sermon_id)
);

ALTER TABLE public.sermon_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY sermon_saves_own_all ON public.sermon_saves FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.sermon_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sermon_id uuid NOT NULL REFERENCES public.sermons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sermon_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY sermon_comments_read_all ON public.sermon_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY sermon_comments_insert_own ON public.sermon_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY sermon_comments_delete_own_or_admin ON public.sermon_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'::app_role));

CREATE INDEX IF NOT EXISTS sermon_comments_sermon_idx ON public.sermon_comments(sermon_id, created_at DESC);

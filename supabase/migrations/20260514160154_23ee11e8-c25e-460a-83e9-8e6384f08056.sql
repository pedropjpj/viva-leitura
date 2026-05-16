
-- Tabela de canais de vídeo (cada canal vira uma "aba" dinâmica)
CREATE TABLE IF NOT EXISTS public.video_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT 'video',
  accent_color text,
  banner_url text,
  categories jsonb NOT NULL DEFAULT '[]'::jsonb,
  content_type text NOT NULL DEFAULT 'mixed',
  is_active boolean NOT NULL DEFAULT true,
  show_in_nav boolean NOT NULL DEFAULT true,
  show_on_home boolean NOT NULL DEFAULT true,
  auto_post_to_feed boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.video_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "channels_read_active" ON public.video_channels
  FOR SELECT TO authenticated
  USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "channels_admin_all" ON public.video_channels
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_video_channels_updated
  BEFORE UPDATE ON public.video_channels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Adiciona vínculo da pregação a um canal e suporte a shorts/playlists
ALTER TABLE public.sermons
  ADD COLUMN IF NOT EXISTS channel_id uuid REFERENCES public.video_channels(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS youtube_kind text NOT NULL DEFAULT 'video';

CREATE INDEX IF NOT EXISTS sermons_channel_id_idx ON public.sermons(channel_id);

-- Seed do canal "Pregações" e migração dos vídeos existentes para ele
INSERT INTO public.video_channels (slug, name, description, icon, accent_color, content_type, display_order)
VALUES ('pregacoes', 'Pregações', 'Vídeos e mensagens para fortalecer sua fé', 'video', '#D4AF37', 'video', 0)
ON CONFLICT (slug) DO NOTHING;

UPDATE public.sermons s
SET channel_id = (SELECT id FROM public.video_channels WHERE slug = 'pregacoes')
WHERE s.channel_id IS NULL;


-- =========================================================
-- COMUNIDADE: posts, reações, comentários
-- =========================================================
CREATE TYPE public.community_post_type AS ENUM ('moment', 'testimony', 'prayer', 'verse_share');
CREATE TYPE public.community_reaction AS ENUM ('amem', 'forte', 'tocou', 'palavra');

CREATE TABLE public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type public.community_post_type NOT NULL DEFAULT 'moment',
  text text,
  image_url text,
  audio_url text,
  verse_ref text,
  verse_text text,
  book_id uuid,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_posts_created_idx ON public.community_posts (created_at DESC) WHERE is_active = true;
CREATE INDEX community_posts_user_idx ON public.community_posts (user_id, created_at DESC);
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY cp_read_active ON public.community_posts FOR SELECT TO authenticated
  USING (is_active = true OR user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY cp_insert_own ON public.community_posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY cp_update_own ON public.community_posts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY cp_delete_own_or_admin ON public.community_posts FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER community_posts_updated BEFORE UPDATE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reaction public.community_reaction NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id, reaction)
);
CREATE INDEX post_reactions_post_idx ON public.post_reactions (post_id);
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY pr_read_all ON public.post_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY pr_insert_own ON public.post_reactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY pr_delete_own ON public.post_reactions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX post_comments_post_idx ON public.post_comments (post_id, created_at);
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY pc_read_all ON public.post_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY pc_insert_own ON public.post_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY pc_delete_own ON public.post_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- =========================================================
-- STREAK e log de atividade
-- =========================================================
CREATE TABLE public.user_activity_log (
  user_id uuid NOT NULL,
  activity_date date NOT NULL,
  kinds jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, activity_date)
);
ALTER TABLE public.user_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY ual_own ON public.user_activity_log FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.user_streaks (
  user_id uuid PRIMARY KEY,
  current_streak int NOT NULL DEFAULT 0,
  longest_streak int NOT NULL DEFAULT 0,
  last_activity_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY us_own ON public.user_streaks FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.register_activity(_kind text)
RETURNS TABLE(current_streak int, longest_streak int, just_continued boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  yest date := today - 1;
  prev_date date;
  prev_streak int;
  prev_longest int;
  new_streak int;
  is_first_today boolean;
BEGIN
  IF uid IS NULL THEN RETURN; END IF;

  INSERT INTO public.user_activity_log (user_id, activity_date, kinds)
  VALUES (uid, today, jsonb_build_object(_kind, true))
  ON CONFLICT (user_id, activity_date)
    DO UPDATE SET kinds = public.user_activity_log.kinds || jsonb_build_object(_kind, true)
  RETURNING (xmax = 0) INTO is_first_today;

  SELECT us.last_activity_date, us.current_streak, us.longest_streak
    INTO prev_date, prev_streak, prev_longest
    FROM public.user_streaks us WHERE us.user_id = uid;

  IF prev_date IS NULL THEN
    new_streak := 1;
  ELSIF prev_date = today THEN
    new_streak := COALESCE(prev_streak, 1);
  ELSIF prev_date = yest THEN
    new_streak := COALESCE(prev_streak, 0) + 1;
  ELSE
    new_streak := 1;
  END IF;

  INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, last_activity_date, updated_at)
  VALUES (uid, new_streak, GREATEST(new_streak, COALESCE(prev_longest,0)), today, now())
  ON CONFLICT (user_id) DO UPDATE
    SET current_streak = EXCLUDED.current_streak,
        longest_streak = GREATEST(EXCLUDED.longest_streak, public.user_streaks.longest_streak),
        last_activity_date = EXCLUDED.last_activity_date,
        updated_at = now();

  current_streak := new_streak;
  longest_streak := GREATEST(new_streak, COALESCE(prev_longest, 0));
  just_continued := (prev_date IS NULL OR prev_date <> today);
  RETURN NEXT;
END;
$$;

-- =========================================================
-- DESAFIOS ESPIRITUAIS
-- =========================================================
CREATE TABLE public.spiritual_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  duration_days int NOT NULL DEFAULT 7,
  emoji text NOT NULL DEFAULT '✨',
  gradient text NOT NULL DEFAULT 'from-primary to-primary',
  is_active boolean NOT NULL DEFAULT true,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.spiritual_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY sc_read_active ON public.spiritual_challenges FOR SELECT TO authenticated
  USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY sc_admin_all ON public.spiritual_challenges FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.user_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  challenge_id uuid NOT NULL REFERENCES public.spiritual_challenges(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_days int[] NOT NULL DEFAULT '{}',
  completed_at timestamptz,
  UNIQUE (user_id, challenge_id)
);
ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY uc_own_all ON public.user_challenges FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Seed inicial de desafios
INSERT INTO public.spiritual_challenges (slug, title, description, duration_days, emoji, gradient, display_order) VALUES
  ('7-dias-salmos', '7 Dias nos Salmos', 'Leia um salmo por dia e medite na presença de Deus.', 7, '📖', 'from-blue-500 to-purple-600', 1),
  ('21-dias-oracao', '21 Dias de Oração', 'Crie o hábito de orar todos os dias por 21 dias seguidos.', 21, '🙏', 'from-orange-400 to-rose-500', 2),
  ('30-dias-gratidao', '30 Dias de Gratidão', 'Compartilhe um motivo de gratidão por dia na comunidade.', 30, '✨', 'from-amber-400 to-pink-500', 3);

-- =========================================================
-- STORAGE bucket community-media
-- =========================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('community-media', 'community-media', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "community media public read" ON storage.objects FOR SELECT
  USING (bucket_id = 'community-media');
CREATE POLICY "community media own insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'community-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "community media own update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'community-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "community media own delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'community-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- =========================================================
-- REALTIME
-- =========================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_comments;

-- =========================================================
-- ESTENDER try_unlock_achievements
-- =========================================================
CREATE OR REPLACE FUNCTION public.try_unlock_achievements(_keys text[])
RETURNS TABLE(achievement_key text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  uid uuid := auth.uid();
  bible_count int;
  prayer_count int;
  dev_fav int;
  hymn_fav int;
  book_fav int;
  books_reading int;
  total_fav int;
  post_count int;
  reactions_received int;
  challenges_done int;
  streak_val int;
  k text;
  goal_val int;
  current_val int;
BEGIN
  IF uid IS NULL THEN RETURN; END IF;

  SELECT count(*) INTO bible_count FROM public.bible_reading_history WHERE user_id = uid;
  SELECT count(*) INTO prayer_count FROM public.prayer_requests WHERE user_id = uid;
  SELECT count(*) FILTER (WHERE type = 'devotional'),
         count(*) FILTER (WHERE type = 'hymn'),
         count(*) FILTER (WHERE type = 'book'),
         count(*)
    INTO dev_fav, hymn_fav, book_fav, total_fav
    FROM public.favorites WHERE user_id = uid;
  SELECT count(*) INTO books_reading FROM public.reading_progress WHERE user_id = uid;
  SELECT count(*) INTO post_count FROM public.community_posts WHERE user_id = uid AND is_active = true;
  SELECT count(*) INTO reactions_received FROM public.post_reactions r
    JOIN public.community_posts p ON p.id = r.post_id WHERE p.user_id = uid;
  SELECT count(*) INTO challenges_done FROM public.user_challenges WHERE user_id = uid AND completed_at IS NOT NULL;
  SELECT current_streak INTO streak_val FROM public.user_streaks WHERE user_id = uid;
  streak_val := COALESCE(streak_val, 0);

  FOREACH k IN ARRAY _keys LOOP
    current_val := NULL; goal_val := NULL;
    CASE k
      WHEN 'bible_1'    THEN current_val := bible_count;       goal_val := 1;
      WHEN 'bible_10'   THEN current_val := bible_count;       goal_val := 10;
      WHEN 'bible_50'   THEN current_val := bible_count;       goal_val := 50;
      WHEN 'bible_200'  THEN current_val := bible_count;       goal_val := 200;
      WHEN 'prayer_1'   THEN current_val := prayer_count;      goal_val := 1;
      WHEN 'prayer_10'  THEN current_val := prayer_count;      goal_val := 10;
      WHEN 'dev_1'      THEN current_val := dev_fav;           goal_val := 1;
      WHEN 'dev_10'     THEN current_val := dev_fav;           goal_val := 10;
      WHEN 'hymn_5'     THEN current_val := hymn_fav;          goal_val := 5;
      WHEN 'book_1'     THEN current_val := books_reading;     goal_val := 1;
      WHEN 'book_5'     THEN current_val := books_reading;     goal_val := 5;
      WHEN 'all_25'     THEN current_val := total_fav;         goal_val := 25;
      WHEN 'streak_7'   THEN current_val := streak_val;        goal_val := 7;
      WHEN 'streak_30'  THEN current_val := streak_val;        goal_val := 30;
      WHEN 'streak_100' THEN current_val := streak_val;        goal_val := 100;
      WHEN 'post_1'     THEN current_val := post_count;        goal_val := 1;
      WHEN 'post_10'    THEN current_val := post_count;        goal_val := 10;
      WHEN 'reactions_50' THEN current_val := reactions_received; goal_val := 50;
      WHEN 'challenge_1' THEN current_val := challenges_done;  goal_val := 1;
      ELSE CONTINUE;
    END CASE;
    IF current_val >= goal_val THEN
      INSERT INTO public.user_achievements (user_id, achievement_key)
      VALUES (uid, k)
      ON CONFLICT DO NOTHING;
      achievement_key := k;
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$function$;

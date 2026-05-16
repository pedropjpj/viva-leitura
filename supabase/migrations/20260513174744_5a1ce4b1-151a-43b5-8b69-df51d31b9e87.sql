
-- 1. Restrict raffle_numbers PII to owner/admin
DROP POLICY IF EXISTS rn_read_all ON public.raffle_numbers;
CREATE POLICY rn_read_owner_or_admin ON public.raffle_numbers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.raffles r
      WHERE r.id = raffle_numbers.raffle_id
        AND (r.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role))
    )
  );

-- Public RPC: only the sold number list (no PII) — used to render availability grid
CREATE OR REPLACE FUNCTION public.raffle_sold_numbers(_raffle_id uuid)
RETURNS TABLE(number integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rn.number
  FROM public.raffle_numbers rn
  WHERE rn.raffle_id = _raffle_id
  ORDER BY rn.number;
$$;
REVOKE ALL ON FUNCTION public.raffle_sold_numbers(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.raffle_sold_numbers(uuid) TO authenticated;

-- 2. Restrict cells SELECT; expose invite-code lookup via SECURITY DEFINER fn
DROP POLICY IF EXISTS cells_lookup_by_invite ON public.cells;

CREATE OR REPLACE FUNCTION public.find_cell_by_invite(_code text)
RETURNS TABLE(id uuid, leader_id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.id, c.leader_id, c.name
  FROM public.cells c
  WHERE upper(c.invite_code) = upper(_code)
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.find_cell_by_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_cell_by_invite(text) TO authenticated;

-- 3. user_achievements: prevent self-grant, validate via SECURITY DEFINER
DROP POLICY IF EXISTS ach_own_all ON public.user_achievements;
CREATE POLICY ach_own_select ON public.user_achievements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY ach_own_delete ON public.user_achievements
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.try_unlock_achievements(_keys text[])
RETURNS TABLE(achievement_key text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  bible_count int;
  prayer_count int;
  dev_fav int;
  hymn_fav int;
  book_fav int;
  books_reading int;
  total_fav int;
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

  FOREACH k IN ARRAY _keys LOOP
    current_val := NULL; goal_val := NULL;
    CASE k
      WHEN 'bible_1'    THEN current_val := bible_count;  goal_val := 1;
      WHEN 'bible_10'   THEN current_val := bible_count;  goal_val := 10;
      WHEN 'bible_50'   THEN current_val := bible_count;  goal_val := 50;
      WHEN 'bible_200'  THEN current_val := bible_count;  goal_val := 200;
      WHEN 'prayer_1'   THEN current_val := prayer_count; goal_val := 1;
      WHEN 'prayer_10'  THEN current_val := prayer_count; goal_val := 10;
      WHEN 'dev_1'      THEN current_val := dev_fav;      goal_val := 1;
      WHEN 'dev_10'     THEN current_val := dev_fav;      goal_val := 10;
      WHEN 'hymn_5'     THEN current_val := hymn_fav;     goal_val := 5;
      WHEN 'book_1'     THEN current_val := books_reading;goal_val := 1;
      WHEN 'book_5'     THEN current_val := books_reading;goal_val := 5;
      WHEN 'all_25'     THEN current_val := total_fav;    goal_val := 25;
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
$$;
REVOKE ALL ON FUNCTION public.try_unlock_achievements(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.try_unlock_achievements(text[]) TO authenticated;

-- 4. realtime.messages: restrict to topics containing the user's uid
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth read own topic" ON realtime.messages;
DROP POLICY IF EXISTS "auth write own topic" ON realtime.messages;
CREATE POLICY "auth read own topic" ON realtime.messages
  FOR SELECT TO authenticated
  USING (realtime.topic() LIKE '%' || auth.uid()::text || '%');
CREATE POLICY "auth write own topic" ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (realtime.topic() LIKE '%' || auth.uid()::text || '%');

-- 5. Revoke anon EXECUTE on SECURITY DEFINER functions in public
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_cell_leader(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_cell_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_cell_assistant(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.search_bible(text, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM anon;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM anon;

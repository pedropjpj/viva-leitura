
-- 1) Hide invite_code column from regular SELECT; only owner via RPC
REVOKE SELECT (invite_code) ON public.cells FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.get_cell_invite_code(_cell_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.invite_code
  FROM public.cells c
  WHERE c.id = _cell_id
    AND (c.leader_id = auth.uid()
         OR public.has_role(auth.uid(), 'admin'::app_role)
         OR public.has_role(auth.uid(), 'pastor'::app_role));
$$;

REVOKE EXECUTE ON FUNCTION public.get_cell_invite_code(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_cell_invite_code(uuid) TO authenticated;

-- 2) Anchor realtime topic policy (avoid substring matching)
DROP POLICY IF EXISTS "auth read own topic" ON realtime.messages;
DROP POLICY IF EXISTS "auth write own topic" ON realtime.messages;

CREATE POLICY "auth read own topic"
ON realtime.messages FOR SELECT TO authenticated
USING (
  realtime.topic() ~ ('(^|[-:])' || (auth.uid())::text || '([-:]|$)')
);

CREATE POLICY "auth write own topic"
ON realtime.messages FOR INSERT TO authenticated
WITH CHECK (
  realtime.topic() ~ ('(^|[-:])' || (auth.uid())::text || '([-:]|$)')
);

-- 3) Remove anon EXECUTE on internal trigger function
REVOKE EXECUTE ON FUNCTION public.notify_on_direct_message() FROM PUBLIC, anon;

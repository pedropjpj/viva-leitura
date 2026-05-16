
-- Helper functions to avoid recursive RLS
CREATE OR REPLACE FUNCTION public.is_cell_leader(_cell_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.cells WHERE id = _cell_id AND leader_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_cell_member(_cell_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.cell_members WHERE cell_id = _cell_id AND user_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_cell_assistant(_cell_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.cell_members WHERE cell_id = _cell_id AND user_id = _user_id AND member_role = 'assistant')
$$;

-- cells
DROP POLICY IF EXISTS cells_member_read ON public.cells;
CREATE POLICY cells_member_read ON public.cells
FOR SELECT TO authenticated
USING (public.is_cell_member(id, auth.uid()));

-- cell_members
DROP POLICY IF EXISTS cm_members_read_same_cell ON public.cell_members;
DROP POLICY IF EXISTS cm_self_read ON public.cell_members;
DROP POLICY IF EXISTS cm_leader_manage ON public.cell_members;

CREATE POLICY cm_self_read ON public.cell_members
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_cell_leader(cell_id, auth.uid()));

CREATE POLICY cm_members_read_same_cell ON public.cell_members
FOR SELECT TO authenticated
USING (public.is_cell_member(cell_id, auth.uid()));

CREATE POLICY cm_leader_manage ON public.cell_members
FOR ALL TO authenticated
USING (public.is_cell_leader(cell_id, auth.uid()))
WITH CHECK (public.is_cell_leader(cell_id, auth.uid()));

-- cell_meetings: replace subqueries that hit cell_members with helpers
DROP POLICY IF EXISTS meetings_assistant_update ON public.cell_meetings;
DROP POLICY IF EXISTS meetings_leader_manage ON public.cell_meetings;
DROP POLICY IF EXISTS meetings_member_read ON public.cell_meetings;
DROP POLICY IF EXISTS meetings_member_volunteer ON public.cell_meetings;

CREATE POLICY meetings_leader_manage ON public.cell_meetings
FOR ALL TO authenticated
USING (cell_id IS NOT NULL AND public.is_cell_leader(cell_id, auth.uid()))
WITH CHECK (cell_id IS NOT NULL AND public.is_cell_leader(cell_id, auth.uid()));

CREATE POLICY meetings_assistant_update ON public.cell_meetings
FOR UPDATE TO authenticated
USING (cell_id IS NOT NULL AND public.is_cell_assistant(cell_id, auth.uid()))
WITH CHECK (cell_id IS NOT NULL AND public.is_cell_assistant(cell_id, auth.uid()));

CREATE POLICY meetings_member_read ON public.cell_meetings
FOR SELECT TO authenticated
USING (cell_id IS NOT NULL AND public.is_cell_member(cell_id, auth.uid()));

CREATE POLICY meetings_member_volunteer ON public.cell_meetings
FOR UPDATE TO authenticated
USING (cell_id IS NOT NULL AND public.is_cell_member(cell_id, auth.uid()))
WITH CHECK (cell_id IS NOT NULL AND public.is_cell_member(cell_id, auth.uid()));

-- cell_disciples
DROP POLICY IF EXISTS disciples_leader_manage ON public.cell_disciples;
CREATE POLICY disciples_leader_manage ON public.cell_disciples
FOR ALL TO authenticated
USING (public.is_cell_leader(cell_id, auth.uid()))
WITH CHECK (public.is_cell_leader(cell_id, auth.uid()));

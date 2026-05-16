
CREATE TABLE public.cells (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  leader_id uuid NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cell_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id uuid NOT NULL REFERENCES public.cells(id) ON DELETE CASCADE,
  user_id uuid NOT NULL UNIQUE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(cell_id, user_id)
);

ALTER TABLE public.cells ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cell_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cells_admin_all" ON public.cells
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role));

CREATE POLICY "cells_leader_manage" ON public.cells
  FOR ALL TO authenticated
  USING (leader_id = auth.uid())
  WITH CHECK (leader_id = auth.uid() AND has_role(auth.uid(), 'leader'::app_role));

CREATE POLICY "cells_member_read" ON public.cells
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cell_members m WHERE m.cell_id = cells.id AND m.user_id = auth.uid()));

CREATE TRIGGER cells_updated_at BEFORE UPDATE ON public.cells
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "cm_admin_all" ON public.cell_members
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role));

CREATE POLICY "cm_leader_manage" ON public.cell_members
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_members.cell_id AND c.leader_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_members.cell_id AND c.leader_id = auth.uid()));

CREATE POLICY "cm_self_read" ON public.cell_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.cells c WHERE c.id = cell_members.cell_id AND c.leader_id = auth.uid()
  ));

ALTER TABLE public.cell_meetings
  ADD COLUMN IF NOT EXISTS cell_id uuid REFERENCES public.cells(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS observation_user_id uuid,
  ADD COLUMN IF NOT EXISTS title text;

DROP POLICY IF EXISTS "cell_meetings_leader_write" ON public.cell_meetings;
DROP POLICY IF EXISTS "cell_meetings_read_all" ON public.cell_meetings;

CREATE POLICY "meetings_admin_all" ON public.cell_meetings
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'pastor'::app_role));

CREATE POLICY "meetings_leader_manage" ON public.cell_meetings
  FOR ALL TO authenticated
  USING (cell_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_meetings.cell_id AND c.leader_id = auth.uid()))
  WITH CHECK (cell_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_meetings.cell_id AND c.leader_id = auth.uid()));

CREATE POLICY "meetings_member_read" ON public.cell_meetings
  FOR SELECT TO authenticated
  USING (cell_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.cell_members m WHERE m.cell_id = cell_meetings.cell_id AND m.user_id = auth.uid()
  ));

CREATE POLICY "meetings_member_volunteer" ON public.cell_meetings
  FOR UPDATE TO authenticated
  USING (cell_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.cell_members m WHERE m.cell_id = cell_meetings.cell_id AND m.user_id = auth.uid()
  ))
  WITH CHECK (cell_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.cell_members m WHERE m.cell_id = cell_meetings.cell_id AND m.user_id = auth.uid()
  ));

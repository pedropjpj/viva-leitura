CREATE TABLE IF NOT EXISTS public.cell_disciples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id uuid NOT NULL REFERENCES public.cells(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(cell_id, email)
);

CREATE INDEX IF NOT EXISTS cell_disciples_email_idx ON public.cell_disciples(lower(email));

ALTER TABLE public.cell_disciples ENABLE ROW LEVEL SECURITY;

CREATE POLICY "disciples_admin_all" ON public.cell_disciples
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'pastor'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'pastor'));

CREATE POLICY "disciples_leader_manage" ON public.cell_disciples
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_disciples.cell_id AND c.leader_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cells c WHERE c.id = cell_disciples.cell_id AND c.leader_id = auth.uid()));

-- Allow any authenticated user to create cells (they become the leader)
DROP POLICY IF EXISTS "cells_leader_manage" ON public.cells;
CREATE POLICY "cells_leader_manage" ON public.cells
  FOR ALL TO authenticated
  USING (leader_id = auth.uid())
  WITH CHECK (leader_id = auth.uid());
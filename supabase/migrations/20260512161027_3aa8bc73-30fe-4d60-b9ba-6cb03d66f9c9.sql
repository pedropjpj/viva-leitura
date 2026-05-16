ALTER TABLE public.cells DROP CONSTRAINT IF EXISTS cells_leader_id_key;
CREATE INDEX IF NOT EXISTS cells_leader_id_idx ON public.cells(leader_id);
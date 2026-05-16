
ALTER TABLE public.cells
  ADD COLUMN IF NOT EXISTS day_of_week TEXT,
  ADD COLUMN IF NOT EXISTS meeting_time TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE;

-- backfill invite codes
UPDATE public.cells SET invite_code = upper(substr(md5(random()::text || id::text), 1, 8)) WHERE invite_code IS NULL;

ALTER TABLE public.cell_members
  ADD COLUMN IF NOT EXISTS member_role TEXT NOT NULL DEFAULT 'member';

-- allow members to read invite link / cell info of cells they belong to (already exists via cells_member_read)
-- Allow ANY authenticated user to look up a cell by invite_code so they can join
DROP POLICY IF EXISTS cells_lookup_by_invite ON public.cells;
CREATE POLICY cells_lookup_by_invite ON public.cells
  FOR SELECT TO authenticated USING (true);

-- Allow users to insert themselves as members (join via invite)
DROP POLICY IF EXISTS cm_self_insert ON public.cell_members;
CREATE POLICY cm_self_insert ON public.cell_members
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Allow users to leave a cell themselves
DROP POLICY IF EXISTS cm_self_delete ON public.cell_members;
CREATE POLICY cm_self_delete ON public.cell_members
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Allow members to read other members of their own cell (needed to display the list)
DROP POLICY IF EXISTS cm_members_read_same_cell ON public.cell_members;
CREATE POLICY cm_members_read_same_cell ON public.cell_members
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.cell_members me WHERE me.cell_id = cell_members.cell_id AND me.user_id = auth.uid())
  );

-- Allow assistants (member_role='assistant') to update meetings of their cell
DROP POLICY IF EXISTS meetings_assistant_update ON public.cell_meetings;
CREATE POLICY meetings_assistant_update ON public.cell_meetings
  FOR UPDATE TO authenticated USING (
    cell_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.cell_members m
      WHERE m.cell_id = cell_meetings.cell_id AND m.user_id = auth.uid() AND m.member_role = 'assistant'
    )
  ) WITH CHECK (
    cell_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.cell_members m
      WHERE m.cell_id = cell_meetings.cell_id AND m.user_id = auth.uid() AND m.member_role = 'assistant'
    )
  );

-- Attendance table
CREATE TABLE IF NOT EXISTS public.cell_meeting_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL,
  user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'going',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (meeting_id, user_id)
);

ALTER TABLE public.cell_meeting_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS att_self_all ON public.cell_meeting_attendance;
CREATE POLICY att_self_all ON public.cell_meeting_attendance
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS att_read_cell ON public.cell_meeting_attendance;
CREATE POLICY att_read_cell ON public.cell_meeting_attendance
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.cell_meetings mt
      JOIN public.cell_members me ON me.cell_id = mt.cell_id
      WHERE mt.id = cell_meeting_attendance.meeting_id AND me.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.cell_meetings mt
      JOIN public.cells c ON c.id = mt.cell_id
      WHERE mt.id = cell_meeting_attendance.meeting_id AND c.leader_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS att_set_updated ON public.cell_meeting_attendance;
CREATE TRIGGER att_set_updated BEFORE UPDATE ON public.cell_meeting_attendance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.prayer_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  area text NOT NULL,
  message text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_prayer_requests_created_at ON public.prayer_requests (created_at DESC);
CREATE INDEX idx_prayer_requests_user ON public.prayer_requests (user_id, created_at DESC);

ALTER TABLE public.prayer_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "prayer_insert_own" ON public.prayer_requests
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "prayer_select_own" ON public.prayer_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "prayer_admin_all" ON public.prayer_requests
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
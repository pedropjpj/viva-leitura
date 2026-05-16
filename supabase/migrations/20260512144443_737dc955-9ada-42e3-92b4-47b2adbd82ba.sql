DROP POLICY IF EXISTS "prayer_admin_all" ON public.prayer_requests;

CREATE POLICY "prayer_staff_all" ON public.prayer_requests
  FOR ALL TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'leader'::app_role)
    OR has_role(auth.uid(), 'pastor'::app_role)
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'leader'::app_role)
    OR has_role(auth.uid(), 'pastor'::app_role)
  );

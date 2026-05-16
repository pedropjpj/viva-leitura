
-- 1. Restrict exclusive book content to active subscribers/admins
DROP POLICY IF EXISTS books_read_active ON public.books;
CREATE POLICY books_read_active ON public.books
FOR SELECT TO authenticated
USING (
  is_active = true AND (
    is_exclusive = false
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.user_id = auth.uid()
        AND (
          s.status = 'active'
          OR (s.status = 'trial' AND s.trial_ends_at > now())
        )
    )
  )
);

-- 2. Restrict private book files to active subscribers/admins
DROP POLICY IF EXISTS files_auth_read ON storage.objects;
CREATE POLICY files_auth_read ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'book-files' AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.user_id = auth.uid()
        AND (
          s.status = 'active'
          OR (s.status = 'trial' AND s.trial_ends_at > now())
        )
    )
  )
);

-- 3. Allow users to delete their own avatars; admins can delete any
CREATE POLICY avatars_user_delete ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY avatars_admin_delete ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars' AND public.has_role(auth.uid(), 'admin'::app_role)
);

-- 4. Defense-in-depth: explicit RESTRICTIVE policy preventing non-admins from
-- writing to user_roles (privilege-escalation hardening)
CREATE POLICY user_roles_no_self_write ON public.user_roles
AS RESTRICTIVE
FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

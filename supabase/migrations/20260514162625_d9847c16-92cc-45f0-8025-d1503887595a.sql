
INSERT INTO storage.buckets (id, name, public)
VALUES ('channel-banners', 'channel-banners', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Channel banners are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'channel-banners');

CREATE POLICY "Admins can upload channel banners"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'channel-banners' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update channel banners"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'channel-banners' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete channel banners"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'channel-banners' AND public.has_role(auth.uid(), 'admin'::app_role));

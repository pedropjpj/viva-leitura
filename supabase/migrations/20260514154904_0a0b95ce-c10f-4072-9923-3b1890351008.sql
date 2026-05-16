ALTER TABLE public.sermons ALTER COLUMN status SET DEFAULT 'published';
UPDATE public.sermons SET status = 'published' WHERE status = 'draft';
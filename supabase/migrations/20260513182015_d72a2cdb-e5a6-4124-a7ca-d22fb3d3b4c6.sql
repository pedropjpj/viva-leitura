
DROP TRIGGER IF EXISTS trg_notify_on_direct_message ON public.direct_messages;
DROP FUNCTION IF EXISTS public.notify_on_direct_message();

DELETE FROM public.notifications WHERE link LIKE '/app/mensagens/%';

-- Prayer reply
ALTER TABLE public.prayer_requests
  ADD COLUMN IF NOT EXISTS admin_reply text,
  ADD COLUMN IF NOT EXISTS replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS replied_by uuid;

-- Achievements
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  achievement_key text NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_key)
);
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY ach_own_all ON public.user_achievements FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Raffles
CREATE TABLE IF NOT EXISTS public.raffles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  prize text,
  total_numbers int NOT NULL DEFAULT 100 CHECK (total_numbers > 0 AND total_numbers <= 1000),
  price numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'open',
  winner_number int,
  winner_name text,
  drawn_at timestamptz,
  draw_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.raffles ENABLE ROW LEVEL SECURITY;

CREATE POLICY raffles_read_all ON public.raffles FOR SELECT TO authenticated USING (true);
CREATE POLICY raffles_owner_insert ON public.raffles FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY raffles_owner_update ON public.raffles FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id OR has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = owner_id OR has_role(auth.uid(),'admin'));
CREATE POLICY raffles_owner_delete ON public.raffles FOR DELETE TO authenticated
  USING (auth.uid() = owner_id OR has_role(auth.uid(),'admin'));

CREATE TRIGGER raffles_updated_at BEFORE UPDATE ON public.raffles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.raffle_numbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  raffle_id uuid NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
  number int NOT NULL,
  buyer_name text NOT NULL,
  buyer_phone text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(raffle_id, number)
);
ALTER TABLE public.raffle_numbers ENABLE ROW LEVEL SECURITY;

CREATE POLICY rn_read_all ON public.raffle_numbers FOR SELECT TO authenticated USING (true);
CREATE POLICY rn_owner_all ON public.raffle_numbers FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.raffles r WHERE r.id = raffle_id AND (r.owner_id = auth.uid() OR has_role(auth.uid(),'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.raffles r WHERE r.id = raffle_id AND (r.owner_id = auth.uid() OR has_role(auth.uid(),'admin'))));

CREATE INDEX IF NOT EXISTS idx_raffle_numbers_raffle ON public.raffle_numbers(raffle_id);
CREATE INDEX IF NOT EXISTS idx_raffles_owner ON public.raffles(owner_id);
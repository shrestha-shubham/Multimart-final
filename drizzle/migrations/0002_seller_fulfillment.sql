CREATE TABLE public.store_owners (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_owners TO authenticated;
GRANT ALL ON public.store_owners TO service_role;
ALTER TABLE public.store_owners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sellers read own store link" ON public.store_owners FOR SELECT TO authenticated USING (auth.uid() = user_id);

ALTER TABLE public.order_items ADD COLUMN fulfillment_status text NOT NULL DEFAULT 'pending'
  CHECK (fulfillment_status IN ('pending','processing','shipped','delivered','cancelled'));
ALTER TABLE public.order_items ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX order_items_store_idx ON public.order_items(store_id);
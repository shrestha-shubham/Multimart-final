CREATE TABLE public.store_link_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id text NOT NULL,
  seller_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('linked','unlinked')),
  changed_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.store_link_history TO service_role;
ALTER TABLE public.store_link_history ENABLE ROW LEVEL SECURITY;
CREATE INDEX store_link_history_created_idx ON public.store_link_history (created_at DESC);
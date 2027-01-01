ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_uuid uuid;
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_uuid_unique ON public.orders (payment_uuid) WHERE payment_uuid IS NOT NULL;
COMMENT ON COLUMN public.orders.payment_uuid IS 'Server-generated eSewa transaction reference; payment is confirmed only by server-side verification.';
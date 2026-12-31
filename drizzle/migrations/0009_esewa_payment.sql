ALTER TABLE public.orders
  ADD COLUMN payment_uuid text,
  ADD COLUMN payment_verified_at timestamptz,
  ADD COLUMN payment_updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.orders
  DROP CONSTRAINT orders_payment_status_check,
  ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'cod', 'refunded'));

CREATE UNIQUE INDEX orders_esewa_payment_uuid_idx
  ON public.orders(payment_uuid)
  WHERE payment_method = 'esewa' AND payment_uuid IS NOT NULL;

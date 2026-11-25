CREATE TABLE public.admin_users (user_id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL ON public.admin_users TO service_role;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own admin flag" ON public.admin_users FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Roles enum
CREATE TYPE public.app_role AS ENUM ('owner', 'field');

-- Allowlist: only these emails can sign up, and this sets their default role
CREATE TABLE public.allowed_emails (
  email text PRIMARY KEY,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.allowed_emails TO authenticated;
GRANT ALL ON public.allowed_emails TO service_role;
ALTER TABLE public.allowed_emails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated can read allowlist" ON public.allowed_emails
  FOR SELECT TO authenticated USING (true);

-- User roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- has_role helper (SECURITY DEFINER — avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- Check if an email is on the allowlist (used before signup + at auth gate).
-- SECURITY DEFINER so it works for anon users too.
CREATE OR REPLACE FUNCTION public.is_email_allowed(_email text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.allowed_emails WHERE lower(email) = lower(_email));
$$;
GRANT EXECUTE ON FUNCTION public.is_email_allowed(text) TO anon, authenticated;

-- Fetch the allowlisted role for an email (used to seed user_roles after signup).
CREATE OR REPLACE FUNCTION public.role_for_email(_email text)
RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.allowed_emails WHERE lower(email) = lower(_email) LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.role_for_email(text) TO anon, authenticated;

-- Seed: the field tech
INSERT INTO public.allowed_emails (email, role) VALUES
  ('jtalltrades8500@gmail.com', 'field');

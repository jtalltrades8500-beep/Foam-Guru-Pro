
CREATE OR REPLACE FUNCTION public.claim_my_role()
RETURNS app_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email text;
  _role app_role;
BEGIN
  SELECT email INTO _email FROM auth.users WHERE id = auth.uid();
  IF _email IS NULL THEN RETURN NULL; END IF;

  SELECT role INTO _role FROM public.allowed_emails WHERE lower(email) = lower(_email) LIMIT 1;
  IF _role IS NULL THEN RETURN NULL; END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), _role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN _role;
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_my_role() TO authenticated;

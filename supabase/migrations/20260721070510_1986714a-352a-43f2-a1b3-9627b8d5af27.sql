
-- Lock down allowed_emails: no direct client reads
DROP POLICY IF EXISTS "authenticated can read allowlist" ON public.allowed_emails;
REVOKE SELECT ON public.allowed_emails FROM authenticated, anon;
GRANT ALL ON public.allowed_emails TO service_role;

-- Revoke EXECUTE on SECURITY DEFINER functions from public/anon/authenticated.
-- These are now only invoked by server-side code using the service role.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.role_for_email(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_email_allowed(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_my_role() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;
GRANT EXECUTE ON FUNCTION public.role_for_email(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_email_allowed(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_my_role() TO service_role;

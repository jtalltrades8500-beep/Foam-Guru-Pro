
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, a.role
FROM auth.users u
JOIN public.allowed_emails a ON lower(a.email) = lower(u.email)
ON CONFLICT (user_id, role) DO NOTHING;

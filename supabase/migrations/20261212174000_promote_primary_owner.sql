INSERT INTO public.allowed_emails (email, role)
VALUES ('jtalltrades8500@gmail.com', 'owner')
ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'owner'::public.app_role
FROM auth.users
WHERE lower(email) = lower('jtalltrades8500@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;

DELETE FROM public.user_roles ur
USING auth.users u
WHERE ur.user_id = u.id
  AND lower(u.email) = lower('jtalltrades8500@gmail.com')
  AND ur.role <> 'owner';

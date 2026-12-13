create table if not exists public.job_reminder_deliveries (
  job_id text not null,
  crew_member_id text not null,
  job_date date not null,
  status text not null check (status in ('sending', 'sent', 'failed')),
  provider_sid text,
  error text,
  updated_at timestamptz not null default now(),
  primary key (job_id, crew_member_id, job_date)
);

alter table public.job_reminder_deliveries enable row level security;
revoke all on table public.job_reminder_deliveries from anon, authenticated;
grant all on table public.job_reminder_deliveries to service_role;

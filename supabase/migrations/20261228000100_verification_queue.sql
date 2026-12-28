-- ============================================================================
-- Migration: Brevo Verification Queue & Grace Login State
-- Supports queuing verification links when Brevo hits its daily/rate limit,
-- logging the user in immediately (queued_grace), and sending a 24h link
-- the next day (link_expires_at = sent_at + 24 hours).
-- ============================================================================

alter table public.profiles
  add column if not exists verification_status text not null default 'pending'
    check (verification_status in ('pending', 'queued_grace', 'verified', 'expired')),
  add column if not exists verification_queued_at timestamptz;

update public.profiles
set verification_status = 'verified'
where email_verified = true
  and verification_status = 'pending';

-- Keep queued_grace users marked as queued_grace until they click their 24h link
create or replace function public.sync_profile_email_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is distinct from old.email_confirmed_at then
    update public.profiles
    set
      email_verified = case
        when verification_status = 'queued_grace' then false
        else new.email_confirmed_at is not null
      end,
      verification_status = case
        when verification_status = 'queued_grace' then 'queued_grace'
        when new.email_confirmed_at is not null then 'verified'
        else 'pending'
      end
    where id = new.id;
  end if;
  return new;
end;
$$;

create table if not exists public.verification_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  email text not null,
  full_name text,
  token text unique not null,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'verified', 'expired', 'failed')),
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  link_expires_at timestamptz,
  verified_at timestamptz,
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create index if not exists idx_verification_queue_status_scheduled
  on public.verification_queue (status, scheduled_for);

create index if not exists idx_verification_queue_user_id
  on public.verification_queue (user_id);

alter table public.verification_queue enable row level security;
revoke all on public.verification_queue from public, anon, authenticated;

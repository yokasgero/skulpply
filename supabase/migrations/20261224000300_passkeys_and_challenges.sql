-- ============================================================================
-- Migration: WebAuthn Passkeys & Challenges stored in Supabase
-- ============================================================================

create table if not exists public.user_passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  credential_id text unique not null,
  public_key text,
  sign_count bigint not null default 0,
  created_at timestamptz default now()
);

alter table public.user_passkeys enable row level security;

create policy "user_passkeys_select_own" on public.user_passkeys
  for select using (auth.uid() = user_id);

create policy "user_passkeys_delete_own" on public.user_passkeys
  for delete using (auth.uid() = user_id);

grant select, delete on public.user_passkeys to authenticated;

create table if not exists public.webauthn_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge text unique not null,
  user_id uuid references public.profiles(id) on delete cascade,
  flow text not null check (flow in ('register', 'authenticate')),
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

alter table public.webauthn_challenges enable row level security;
revoke all on public.webauthn_challenges from public, anon, authenticated;

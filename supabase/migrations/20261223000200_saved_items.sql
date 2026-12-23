create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  item_type text not null check (item_type in ('opportunity','master_field')),
  item_key text not null,
  created_at timestamptz default now(),
  unique (user_id, item_type, item_key)
);

alter table public.saved_items enable row level security;

drop policy if exists "saved_items_select_owner" on public.saved_items;
create policy "saved_items_select_owner" on public.saved_items for select
  using (auth.uid() = user_id);

drop policy if exists "saved_items_insert_owner" on public.saved_items;
create policy "saved_items_insert_owner" on public.saved_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "saved_items_delete_owner" on public.saved_items;
create policy "saved_items_delete_owner" on public.saved_items for delete
  using (auth.uid() = user_id);

revoke all on public.saved_items from anon, authenticated;
grant select, insert, delete on public.saved_items to authenticated;

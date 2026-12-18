begin;
create table if not exists public.store_banner (
  id integer primary key check (id = 1),
  message text not null check (length(message) <= 240)
);
insert into public.store_banner values (1, 'RESULT — Shop the collection') on conflict (id) do nothing;
alter table public.store_banner enable row level security;
revoke all on public.store_banner from public, anon, authenticated;
grant select on public.store_banner to anon, authenticated;
grant update(message) on public.store_banner to authenticated;
drop policy if exists "Read announcement" on public.store_banner;
create policy "Read announcement" on public.store_banner for select to anon, authenticated using (true);
drop policy if exists "Admin edits announcement" on public.store_banner;
create policy "Admin edits announcement" on public.store_banner for update to authenticated
  using (exists(select 1 from public.store_admins where user_id=(select auth.uid())))
  with check (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
commit;

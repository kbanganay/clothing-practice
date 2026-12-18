begin;
create table if not exists public.store_messages (
  id uuid primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  sender_id uuid default auth.uid() references auth.users(id) on delete set null,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists store_messages_thread on public.store_messages(customer_id, created_at desc, id desc);
alter table public.store_messages enable row level security;
revoke all on public.store_messages from public, anon, authenticated;
grant select, insert(id,customer_id,body) on public.store_messages to authenticated;
drop policy if exists "Read support conversations" on public.store_messages;
create policy "Read support conversations" on public.store_messages for select to authenticated
using (customer_id = (select auth.uid()) or exists(select 1 from public.store_admins where user_id=(select auth.uid())));
drop policy if exists "Send support messages" on public.store_messages;
create policy "Send support messages" on public.store_messages for insert to authenticated
with check (sender_id=(select auth.uid()) and
  (customer_id=(select auth.uid()) or exists(select 1 from public.store_admins where user_id=(select auth.uid()))));
create or replace function public.store_message_inbox() returns table(customer_id uuid, preview text, sent_at timestamptz)
language sql stable security invoker set search_path='' as $$
  select t.customer_id,t.body,t.created_at from (
    select distinct on (m.customer_id) m.customer_id,m.body,m.created_at from public.store_messages m
    where exists(select 1 from public.store_admins where user_id=(select auth.uid()))
    order by m.customer_id,m.created_at desc,m.id desc
  ) t order by t.created_at desc,t.customer_id;
$$;
revoke all on function public.store_message_inbox() from public,anon;
grant execute on function public.store_message_inbox() to authenticated;
commit;

begin;
create table public.store_message_reads (
  reader_id uuid not null references auth.users(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  seen_at timestamptz not null,
  seen_id uuid not null,
  primary key(reader_id, customer_id)
);
alter table public.store_message_reads enable row level security;
revoke all on public.store_message_reads from public, anon, authenticated;
grant select on public.store_message_reads to authenticated;
create policy "Read own message position" on public.store_message_reads for select to authenticated
using (reader_id=(select auth.uid()));

create function public.mark_store_thread_read(last_message uuid) returns void
language sql security definer set search_path='' as $$
  insert into public.store_message_reads as r(reader_id,customer_id,seen_at,seen_id)
  select auth.uid(),m.customer_id,m.created_at,m.id from public.store_messages m
  where m.id=last_message and (m.customer_id=auth.uid() or exists
    (select 1 from public.store_admins a where a.user_id=auth.uid()))
  on conflict(reader_id,customer_id) do update set seen_at=excluded.seen_at,seen_id=excluded.seen_id
  where (r.seen_at,r.seen_id)<(excluded.seen_at,excluded.seen_id);
$$;

create function public.store_unread_counts() returns table(customer_id uuid, unread integer)
language sql stable security invoker set search_path='' as $$
  select m.customer_id,count(*)::integer from public.store_messages m
  left join public.store_message_reads r on r.customer_id=m.customer_id and r.reader_id=(select auth.uid())
  where (case when m.customer_id=(select auth.uid()) then m.sender_id is distinct from m.customer_id
              else m.sender_id=m.customer_id end)
    and (r.seen_id is null or (m.created_at,m.id)>(r.seen_at,r.seen_id))
  group by m.customer_id;
$$;
revoke all on function public.mark_store_thread_read(uuid), public.store_unread_counts() from public, anon;
grant execute on function public.mark_store_thread_read(uuid), public.store_unread_counts() to authenticated;
commit;

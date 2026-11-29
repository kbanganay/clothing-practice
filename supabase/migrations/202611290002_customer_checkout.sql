begin;

create or replace function public.require_store_customer()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.store_admins where user_id = new.user_id) then
    raise exception 'Only customer accounts can place orders.';
  end if;
  return new;
end $$;

revoke all on function public.require_store_customer() from public, anon, authenticated;
drop trigger if exists orders_require_customer on public.store_orders;
create trigger orders_require_customer before insert on public.store_orders
  for each row execute function public.require_store_customer();

commit;

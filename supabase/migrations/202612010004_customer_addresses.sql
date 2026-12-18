begin;
create table public.customer_addresses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country text not null check (country = 'Philippines'),
  first_name text not null check (length(trim(first_name)) between 1 and 100),
  last_name text not null check (length(trim(last_name)) between 1 and 100),
  street text not null check (length(trim(street)) between 1 and 250),
  barangay text not null check (length(trim(barangay)) between 1 and 120),
  postal_code text not null check (postal_code ~ '^[0-9]{4}$'),
  city text not null check (length(trim(city)) between 1 and 120),
  region text not null check (length(trim(region)) between 1 and 120),
  phone text not null check (phone ~ '^[+0-9 ()-]{7,24}$')
);
alter table public.customer_addresses enable row level security;
revoke all on public.customer_addresses from public, anon, authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
create policy own_address on public.customer_addresses for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.store_orders add column shipping_address jsonb;
create function public.snapshot_shipping_address() returns trigger
language plpgsql set search_path = '' as $$
begin
  select to_jsonb(a) - 'user_id' into new.shipping_address
  from public.customer_addresses a where a.user_id = new.user_id;
  if new.shipping_address is null then raise exception 'Save a delivery address before ordering.'; end if;
  return new;
end $$;
create trigger store_order_shipping before insert on public.store_orders
for each row execute function public.snapshot_shipping_address();
commit;

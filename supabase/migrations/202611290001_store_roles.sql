begin;

create table if not exists public.store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.store_admins enable row level security;
revoke all on public.store_admins from public, anon, authenticated;
grant select on public.store_admins to authenticated;
drop policy if exists "Read own admin membership" on public.store_admins;
create policy "Read own admin membership" on public.store_admins
  for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.product_prices (
  product_id text primary key,
  price numeric(8,2) not null check (price > 0)
);
alter table public.product_prices enable row level security;
revoke all on public.product_prices from public, anon, authenticated;
grant select on public.product_prices to anon, authenticated;
grant update (price) on public.product_prices to authenticated;
drop policy if exists "Read catalog prices" on public.product_prices;
create policy "Read catalog prices" on public.product_prices
  for select to anon, authenticated using (true);
drop policy if exists "Admins edit prices" on public.product_prices;
create policy "Admins edit prices" on public.product_prices
  for update to authenticated
  using (exists (select 1 from public.store_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.store_admins where user_id = (select auth.uid())));

insert into public.product_prices (product_id, price) values
  ('my-shirt', 48), ('cc-graphic', 52), ('oxford-sky', 74), ('cardigan-olive', 96),
  ('hoodie-heather', 88), ('sweat-lilac', 78), ('polo-forest', 62), ('henley-brick', 56),
  ('breton', 58), ('oversized-ochre', 52)
on conflict (product_id) do nothing;

alter table public.product_prices add column if not exists stock integer not null default 0 check (stock >= 0);
grant update (stock) on public.product_prices to authenticated;

-- Bind this one-time grant to the existing confirmed identity.
do $$
declare owner_id uuid;
begin
  select id into strict owner_id from auth.users
  where id = '3fd993d1-2518-4224-84c5-17299fe72b72'
    and lower(email) = 'kobebanganay@gmail.com' and email_confirmed_at is not null;
  insert into public.store_admins values (owner_id) on conflict do nothing;
end $$;

create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  items jsonb not null,
  total numeric not null,
  unique(user_id, request_id)
);
alter table public.store_orders enable row level security;
revoke all on public.store_orders from public, anon, authenticated;
grant select on public.store_orders to authenticated;
drop policy if exists "Read own orders or manage store" on public.store_orders;
create policy "Read own orders or manage store" on public.store_orders for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.store_admins where user_id = (select auth.uid())));

create or replace function public.place_store_order(cart jsonb, attempt uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  receipt uuid;
  line record;
  qty integer;
  unit_price numeric;
  purchased jsonb := '[]';
  amount numeric := 0;
begin
  perform 1 from auth.users where id = buyer for update;
  if not found then raise exception 'Sign in to place an order.'; end if;
  select id into receipt from public.store_orders where user_id = buyer and request_id = attempt;
  if found then return receipt; end if;
  if attempt is null or jsonb_typeof(cart) is distinct from 'object' or cart = '{}' or length(cart::text) > 4096
    then raise exception 'Invalid cart.'; end if;
  for line in select * from jsonb_each_text(cart) order by key loop
    if line.value is null or line.value !~ '^[1-9][0-9]{0,5}$' then raise exception 'Invalid quantity.'; end if;
    qty := line.value::integer;
    update public.product_prices set stock = stock - qty
      where product_id = line.key and stock >= qty returning price into unit_price;
    if not found then raise exception 'Stock changed. Review your cart.'; end if;
    purchased := purchased || jsonb_build_array(jsonb_build_object('product_id', line.key, 'quantity', qty, 'price', unit_price));
    amount := amount + qty * unit_price;
  end loop;
  insert into public.store_orders(user_id, request_id, items, total)
    values (buyer, attempt, purchased, amount) returning id into receipt;
  return receipt;
end $$;

create or replace function public.store_accounts() returns table (
  id uuid, email text, last_sign_in_at timestamptz, is_admin boolean
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.store_admins a where a.user_id = auth.uid()) then raise exception 'Admin access required.'; end if;
  return query select u.id, u.email::text, u.last_sign_in_at, a.user_id is not null
    from auth.users u left join public.store_admins a on a.user_id = u.id order by u.created_at desc, u.id;
end $$;

create or replace function public.delete_store_customer(customer uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.store_admins where user_id = auth.uid()) then raise exception 'Admin access required.'; end if;
  perform 1 from auth.users where id = customer for update;
  if not found then raise exception 'Account no longer exists.'; end if;
  if exists (select 1 from public.store_admins where user_id = customer) then raise exception 'Admin accounts are protected.'; end if;
  delete from auth.users where id = customer;
end $$;

revoke all on function public.place_store_order(jsonb, uuid), public.store_accounts(), public.delete_store_customer(uuid) from public, anon;
grant execute on function public.place_store_order(jsonb, uuid), public.store_accounts(), public.delete_store_customer(uuid) to authenticated;
commit;

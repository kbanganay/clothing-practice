begin;
alter table public.product_prices add column if not exists size_stock jsonb;
-- Keep the existing aggregate intact until the owner allocates actual sizes.
update public.product_prices set size_stock = jsonb_build_object('S',0,'M',stock,'L',0,'XL',0) where size_stock is null;
alter table public.product_prices alter column size_stock set default '{"S":0,"M":0,"L":0,"XL":0}', alter column size_stock set not null;

create or replace function public.sync_size_stock() returns trigger
language plpgsql set search_path = '' as $$
declare
  variant text;
  total bigint := 0;
begin
  if jsonb_typeof(new.size_stock) <> 'object' or new.size_stock - array['S','M','L','XL'] <> '{}'::jsonb then
    raise exception 'Invalid sizes.';
  end if;
  foreach variant in array array['S','M','L','XL'] loop
    if jsonb_typeof(new.size_stock->variant) is distinct from 'number' or new.size_stock->>variant !~ '^[0-9]+$' then
      raise exception 'Each size needs a nonnegative whole number.';
    end if;
    total := total + (new.size_stock->>variant)::integer;
  end loop;
  new.stock := total;
  return new;
end $$;
drop trigger if exists sync_size_stock on public.product_prices;
create trigger sync_size_stock before insert or update on public.product_prices for each row execute function public.sync_size_stock();
grant update(size_stock) on public.product_prices to authenticated;
revoke update(stock) on public.product_prices from authenticated;
create or replace function public.place_store_order(cart jsonb, attempt uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  receipt uuid;
  line record;
  sku text;
  variant text;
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
    sku := split_part(line.key, '|', 1);
    variant := split_part(line.key, '|', 2);
    if line.key <> (sku || '|' || variant) or variant not in ('S','M','L','XL') then raise exception 'Choose a valid size.'; end if;
    update public.product_prices set size_stock = jsonb_set(size_stock, array[variant], to_jsonb((size_stock->>variant)::int - qty))
      where product_id = sku and (size_stock->>variant)::int >= qty returning price into unit_price;
    if not found then raise exception 'Stock changed. Review your cart.'; end if;
    purchased := purchased || jsonb_build_array(jsonb_build_object('product_id', sku, 'size', variant, 'quantity', qty, 'price', unit_price));
    amount := amount + qty * unit_price;
  end loop;
  insert into public.store_orders(user_id, request_id, items, total)
    values (buyer, attempt, purchased, amount) returning id into receipt;
  return receipt;
end $$;

commit;

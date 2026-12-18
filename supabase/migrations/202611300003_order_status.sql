begin;

alter table public.store_orders
  add column if not exists status text not null default 'pending'
    check (status in ('pending','completed','cancelled')),
  add column if not exists resolved_at timestamptz;

create or replace function public.resolve_store_order(order_id uuid, decision text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  receipt public.store_orders;
  line jsonb;
  variant text;
  manager boolean;
begin
  if auth.uid() is null or decision is null or decision not in ('completed','cancelled') then
    raise exception 'Invalid order request.';
  end if;
  select exists(select 1 from public.store_admins where user_id = auth.uid()) into manager;
  select * into receipt from public.store_orders
    where id = order_id and (manager or user_id = auth.uid()) for update;
  if not found or (decision = 'completed' and not manager) then
    raise exception 'Order action unavailable.';
  end if;
  if receipt.status = decision then return; end if;
  if receipt.status <> 'pending' then raise exception 'This order has already been resolved.'; end if;

  if decision = 'cancelled' then
    for line in select value from jsonb_array_elements(receipt.items)
        order by value->>'product_id', value->>'size' loop
      -- The size migration placed legacy, unsized stock under M.
      variant := coalesce(line->>'size','M');
      update public.product_prices
        set size_stock = jsonb_set(size_stock, array[variant],
          to_jsonb((size_stock->>variant)::int + (line->>'quantity')::int))
        where product_id = line->>'product_id' and size_stock ? variant;
      if not found then raise exception 'Inventory unavailable. Order cancellation was rolled back.'; end if;
    end loop;
  end if;
  update public.store_orders set status = decision, resolved_at = now() where id = order_id;
end $$;
revoke all on function public.resolve_store_order(uuid,text) from public, anon;
grant execute on function public.resolve_store_order(uuid,text) to authenticated;
commit;

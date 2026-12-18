begin;
alter table public.product_prices add column if not exists inventory_edited_at timestamptz;
alter table public.product_prices alter column inventory_edited_at set default clock_timestamp();

create or replace function public.stamp_inventory_edit() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.inventory_edited_at := clock_timestamp();
  return new;
end $$;

-- Every dashboard Save includes price, including stock-only edits.
-- Checkout and cancellation update stock without including price.
drop trigger if exists stamp_inventory_edit on public.product_prices;
create trigger stamp_inventory_edit before update of price on public.product_prices
for each row execute function public.stamp_inventory_edit();
commit;

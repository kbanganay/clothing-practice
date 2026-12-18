begin;
-- price remains the amount charged by checkout and recorded on receipts.
alter table public.product_prices add column if not exists original_price numeric(8,2)
  check (original_price is null or original_price > price);
grant insert(original_price), update(original_price) on public.product_prices to authenticated;
commit;

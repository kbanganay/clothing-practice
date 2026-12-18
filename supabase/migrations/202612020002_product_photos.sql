begin;
alter table public.product_prices add column if not exists photo_paths jsonb not null default '{}';
grant update(photo_paths) on public.product_prices to authenticated;
commit;

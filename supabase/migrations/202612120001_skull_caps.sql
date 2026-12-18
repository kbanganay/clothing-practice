alter table public.product_prices drop constraint if exists product_prices_category_check;
alter table public.product_prices add constraint product_prices_category_check
  check (category in ('Tops', 'Shorts', 'Accessories'));

insert into public.product_prices (product_id, price)
values ('result-skull-cap-black', 450), ('result-skull-cap-white', 450)
on conflict (product_id) do nothing;

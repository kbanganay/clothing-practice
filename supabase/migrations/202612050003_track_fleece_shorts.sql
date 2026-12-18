insert into public.product_prices (product_id, price)
values ('track-fleece-shorts', 950)
on conflict (product_id) do nothing;

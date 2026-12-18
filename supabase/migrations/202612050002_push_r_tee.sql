insert into public.product_prices (product_id, price)
values ('push-r-black', 900)
on conflict (product_id) do nothing;

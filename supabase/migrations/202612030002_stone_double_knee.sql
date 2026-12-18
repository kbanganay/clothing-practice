insert into public.product_prices (product_id, price)
values ('stone-double-knee', 950)
on conflict (product_id) do nothing;

insert into public.product_prices (product_id, price)
values ('result-camo', 925)
on conflict (product_id) do nothing;

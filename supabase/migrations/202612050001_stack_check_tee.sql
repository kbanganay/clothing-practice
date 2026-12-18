insert into public.product_prices (product_id, price)
values ('stack-check-white', 900), ('stack-check-black', 900)
on conflict (product_id) do nothing;

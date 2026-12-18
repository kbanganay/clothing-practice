insert into public.product_prices (product_id, price)
values ('result-script-tee', 900)
on conflict (product_id) do nothing;

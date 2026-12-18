insert into public.product_prices (product_id, price)
values ('result-puffer-black', 950), ('result-puffer-red', 950)
on conflict (product_id) do nothing;

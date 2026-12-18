insert into public.product_prices (product_id, price) values ('3bda22bf-4339-46aa-8237-5a1e9308df57', 1250)
on conflict (product_id) do nothing;

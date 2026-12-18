insert into public.product_prices (product_id, price)
values ('track-star-runner-tee', 900)
on conflict (product_id) do nothing;

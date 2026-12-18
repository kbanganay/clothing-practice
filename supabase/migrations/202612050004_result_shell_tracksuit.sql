insert into public.product_prices (product_id, price)
values ('result-shell-jacket', 950), ('result-shell-pants', 950)
on conflict (product_id) do nothing;

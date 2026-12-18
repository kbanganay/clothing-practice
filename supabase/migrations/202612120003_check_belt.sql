insert into public.product_prices (product_id, price) values ('result-check-belt',850) on conflict (product_id) do nothing;
-- Checkout uses the existing M stock bucket for one-size caps.
update public.product_prices set size_stock = jsonb_build_object('S',0,'M',stock,'L',0,'XL',0)
where product_id in ('result-skull-cap-black','result-skull-cap-white');

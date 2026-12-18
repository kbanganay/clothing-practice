-- One-time sample quantities. sync_size_stock calculates the total.
insert into public.product_prices as p (product_id, price, size_stock)
values
  ('result-shell-jacket', 2150, '{"S":3,"M":4,"L":3,"XL":6}'::jsonb),
  ('result-shell-pants', 1650, '{"S":1,"M":0,"L":1,"XL":2}'::jsonb),
  ('track-fleece-shorts', 1050, '{"S":14,"M":11,"L":11,"XL":9}'::jsonb),
  ('stone-double-knee', 1350, '{"S":3,"M":2,"L":1,"XL":6}'::jsonb),
  ('push-r-black', 900, '{"S":0,"M":1,"L":1,"XL":0}'::jsonb),
  ('stack-check-white', 900, '{"S":12,"M":9,"L":10,"XL":3}'::jsonb),
  ('stack-check-black', 900, '{"S":8,"M":6,"L":4,"XL":1}'::jsonb),
  ('result-script-tee', 900, '{"S":11,"M":13,"L":18,"XL":9}'::jsonb),
  ('track-star-runner-tee', 900, '{"S":0,"M":1,"L":0,"XL":2}'::jsonb),
  ('3bda22bf-4339-46aa-8237-5a1e9308df57', 1250, '{"S":10,"M":7,"L":4,"XL":6}'::jsonb)
on conflict (product_id) do update
set size_stock = excluded.size_stock
where p.stock = 0
returning product_id, size_stock, stock;

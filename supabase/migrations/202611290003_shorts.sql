insert into public.product_prices (product_id, price, stock) values
  ('thorn-cargo', 64, 0),
  ('star-denim', 68, 0),
  ('chevron-mesh', 54, 0)
on conflict (product_id) do nothing;

-- Add missing catalog rows using the current peso prices and zero-stock defaults.
insert into public.product_prices (product_id, price) values
  ('breton', 875),
  ('cardigan-olive', 950),
  ('cc-graphic', 900),
  ('chevron-mesh', 850),
  ('henley-brick', 875),
  ('hoodie-heather', 950),
  ('my-shirt', 850),
  ('oversized-ochre', 850),
  ('oxford-sky', 925),
  ('polo-forest', 900),
  ('star-denim', 950),
  ('sweat-lilac', 925),
  ('thorn-cargo', 925)
on conflict (product_id) do nothing;

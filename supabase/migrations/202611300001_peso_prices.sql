update public.product_prices as product
set price = catalog.price
from (values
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
) as catalog(product_id, price)
where product.product_id = catalog.product_id;

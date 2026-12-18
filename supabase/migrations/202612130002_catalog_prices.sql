begin;
insert into public.product_prices (product_id,price) values
 ('result-shell-jacket',2150), ('result-shell-pants',1650),
 ('track-fleece-shorts',1050), ('stone-double-knee',1350),
 ('push-r-black',900), ('stack-check-white',900), ('stack-check-black',900),
 ('result-script-tee',900), ('track-star-runner-tee',900)
on conflict (product_id) do nothing;

update public.product_prices as p set price = v.new_price
from (values
 ('result-puffer-black',950,2950), ('result-puffer-red',950,2950),
 ('result-shell-jacket',950,2150), ('result-shell-pants',950,1650),
 ('track-fleece-shorts',950,1050), ('stone-double-knee',950,1350),
 ('result-camo',925,1250), ('3bda22bf-4339-46aa-8237-5a1e9308df57',950,1250)
) as v(id,old_price,new_price)
where p.product_id = v.id and p.price = v.old_price and p.original_price is null
and (p.inventory_edited_at is null or p.inventory_edited_at < timestamptz '2026-12-13 00:00:00+08');
commit;

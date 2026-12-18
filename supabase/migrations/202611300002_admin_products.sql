begin;

alter table public.product_prices
  add column if not exists name text check (length(trim(name)) between 1 and 120),
  add column if not exists category text check (category in ('Tops','Shorts')),
  add column if not exists description text check (length(description) <= 2000),
  add column if not exists image_path text;

grant insert(product_id,name,category,description,image_path,price,size_stock)
  on public.product_prices to authenticated;
drop policy if exists "Admins create products" on public.product_prices;
create policy "Admins create products" on public.product_prices for insert to authenticated
  with check (exists (select 1 from public.store_admins where user_id = (select auth.uid()))
    and name is not null and category is not null and image_path is not null
    and product_id ~ '^[0-9a-f-]{36}$'
    and image_path in (product_id || '.png', product_id || '.jpg', product_id || '.webp'));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Admins upload product photos" on storage.objects;
create policy "Admins upload product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and exists
    (select 1 from public.store_admins where user_id = (select auth.uid())));

drop policy if exists "Admins read product uploads" on storage.objects;
create policy "Admins read product uploads" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and exists
    (select 1 from public.store_admins where user_id = (select auth.uid())));

drop policy if exists "Admins remove unused product photos" on storage.objects;
create policy "Admins remove unused product photos" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and exists
    (select 1 from public.store_admins where user_id = (select auth.uid()))
    and not exists (select 1 from public.product_prices p where p.image_path = storage.objects.name));

commit;

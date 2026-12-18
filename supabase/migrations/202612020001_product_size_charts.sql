begin;
alter table public.product_prices add column if not exists size_chart_path text;
grant update(size_chart_path) on public.product_prices to authenticated;

drop policy if exists "Keep assigned size charts" on storage.objects;
create policy "Keep assigned size charts" on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'product-images' or not exists (
  select 1 from public.product_prices p where p.size_chart_path = storage.objects.name
));
commit;

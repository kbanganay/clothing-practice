begin;
-- Existing store_banner and product_prices RLS restrict updates to store_admins.
alter table public.store_banner
  add column if not exists website jsonb not null default '{}'::jsonb
    check (jsonb_typeof(website) = 'object' and octet_length(website::text) <= 131072),
  add column if not exists website_revision integer not null default 0;
grant update (website, website_revision) on public.store_banner to authenticated;
grant update (name, description) on public.product_prices to authenticated;
commit;

-- Explicit privileges for the API roles.
--
-- Migrations 0100-0700 were written for the platform default that grants the API roles
-- (anon, authenticated, service_role) ALL on new public tables, and then narrow it with
-- REVOKE and column GRANT statements. Newer Supabase projects no longer grant anything
-- by default, so on those projects every table was unreachable ("permission denied")
-- even for service_role.
--
-- This migration states the privileges outright, so the result does not depend on the
-- platform default:
--   1. grant what the old default granted, minus the privileges migration 0600 removes
--      (TRUNCATE, REFERENCES, TRIGGER and sequence access for anon/authenticated);
--   2. replay the narrowing from migrations 0200, 0400, 0700 for the tables it targets;
--   3. set default privileges so future tables behave the same.
-- On a project with the old default this is a no-op; packages/db/tests/api-grants.test.ts
-- proves both paths end with identical grants. Row Level Security remains the control for
-- row access; these grants only decide which roles may attempt an operation.

-- 1. Tables, views and sequences that exist now ---------------------------------------

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- 2. Narrowing (same statements as the migrations that introduced each table) -----------

-- 0200: identity and tenancy
revoke all on table public.businesses from anon;
revoke insert, update, delete on table public.businesses from authenticated;
grant update (
  display_name, legal_name, contact_email, contact_phone, whatsapp_number,
  state_region, city, address_line
) on table public.businesses to authenticated;

revoke all on table public.business_memberships from anon;
revoke insert, update, delete on table public.business_memberships from authenticated;
grant update (accepted_at) on table public.business_memberships to authenticated;

revoke all on table public.staff_profiles from anon;
revoke insert, update, delete on table public.staff_profiles from authenticated;

revoke all on table public.impersonation_sessions from anon;
revoke insert, update, delete on table public.impersonation_sessions from authenticated;

-- 0400: commercial catalogue
do $$
declare
  t text;
begin
  foreach t in array array[
    'feature_definitions', 'commercial_products', 'product_included_items',
    'product_feature_grants', 'product_compatibility', 'tax_rules', 'fee_rules',
    'discount_rules', 'discount_targets', 'price_records'
  ] loop
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end;
$$;

revoke all on public.public_price_list from anon, authenticated;
grant select on public.public_price_list to anon, authenticated, service_role;

revoke all on table public.platform_settings from anon;
revoke insert, delete on table public.platform_settings from authenticated;

-- 0500: orders and entitlements
do $$
declare
  t text;
begin
  foreach t in array array[
    'quotes', 'quote_items', 'orders', 'order_line_items', 'entitlements', 'entitlement_events'
  ] loop
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on table public.%I from authenticated', t);
  end loop;
end;
$$;

-- 0700: themes and websites
revoke all on public.public_theme_catalogue from anon, authenticated;
grant select on public.public_theme_catalogue to anon, authenticated, service_role;

revoke all on table public.themes, public.theme_versions from anon;
revoke delete on table public.themes, public.theme_versions from authenticated;
revoke all on table public.websites, public.website_pages, public.page_sections from anon;
revoke insert, update, delete on table public.websites, public.website_pages, public.page_sections
  from authenticated;

-- 3. Tables and sequences created by later migrations ---------------------------------------
-- Same model as above. Every new table still needs Row Level Security and a policy
-- (packages/db/tests/schema-coverage.test.ts), and a deliberate REVOKE where the API
-- roles should not write. Functions get no default grant: grant EXECUTE explicitly.

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- Foundation: schemas, extensions, shared enums and utility functions.
--
-- Schemas
--   public   application tables, protected by Row Level Security
--   private  helper functions and internals, never exposed through the Data API
--   audit    append-only audit trail

create schema if not exists extensions;
create schema if not exists private;
create schema if not exists audit;

create extension if not exists citext with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

revoke all on schema private from public;
revoke all on schema audit from public;
-- Postgres grants EXECUTE on new functions to PUBLIC by default. That global default
-- cannot be revoked per schema, so it is revoked for functions created by the
-- migration role; 20261220000600 also revokes it from every private function.
-- Private helpers must be granted explicitly, function by function.
alter default privileges revoke execute on functions from public;
-- Policies call private helpers, so the API roles need USAGE on the schema and
-- EXECUTE on the specific helper functions (granted per function).
grant usage on schema private to anon, authenticated, service_role;
grant usage on schema audit to authenticated, service_role;

-- Shared enums -----------------------------------------------------------------

create type public.business_status as enum ('prospect', 'active', 'suspended', 'closed');
create type public.membership_role as enum ('owner', 'editor', 'viewer');
create type public.staff_role as enum ('support', 'operator', 'admin', 'super_admin');
create type public.record_status as enum ('draft', 'active', 'inactive', 'archived');

-- Utility functions ----------------------------------------------------------

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Rejects every UPDATE and DELETE. Attach to append-only tables.
create function private.reject_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% on %.% is not allowed: table is append-only',
    tg_op, tg_table_schema, tg_table_name
    using errcode = 'insufficient_privilege';
end;
$$;
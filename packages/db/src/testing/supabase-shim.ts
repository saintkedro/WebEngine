/**
 * The minimum of Supabase's platform setup that the migrations depend on: API roles,
 * the auth schema with auth.users and auth.uid(), and Supabase's default grants.
 * Used only with PGlite so that migrations and RLS policies can be tested without a
 * Supabase project or Docker. Keep in step with Supabase behaviour.
 */
export const SUPABASE_SHIM_SQL = `
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

-- Supabase leaves email_confirmed_at null until the address is verified. Test users are
-- confirmed by default; tests set it to null to exercise unconfirmed accounts.
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  email_confirmed_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.sub', true),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    ),
    ''
  )::uuid;
$$;

create function auth.role() returns text
language sql stable
as $$
  select coalesce(
    current_setting('request.jwt.claim.role', true),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );
$$;

create function auth.jwt() returns jsonb
language sql stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')
  )::jsonb;
$$;

grant execute on function auth.uid() to anon, authenticated, service_role;
grant execute on function auth.role() to anon, authenticated, service_role;
grant execute on function auth.jwt() to anon, authenticated, service_role;

grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;
`;

/**
 * The same platform setup without default grants on new public objects, as newer Supabase
 * projects are created (the API roles then need explicit grants). See migration 0800.
 */
export const SUPABASE_SHIM_RESTRICTED_SQL = SUPABASE_SHIM_SQL.replace(
  /^alter default privileges in schema public grant all on \w+ to anon, authenticated, service_role;\n/gm,
  '',
);

-- Identity and tenancy: industries, businesses (tenants), memberships, EDS staff,
-- impersonation sessions, and the helper functions every RLS policy relies on.

-- Industries (global, administrator-editable) --------------------------------

create table public.industries (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  name text not null check (length(name) between 2 and 80),
  default_page_blueprint jsonb not null default '{}'::jsonb
    check (jsonb_typeof(default_page_blueprint) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger industries_touch before update on public.industries
  for each row execute function private.touch_updated_at();

-- Businesses (the tenant) ------------------------------------------------------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique
    check (slug::text ~ '^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$'),
  display_name text not null check (length(display_name) between 2 and 120),
  legal_name text check (legal_name is null or length(legal_name) between 2 and 200),
  industry_id uuid references public.industries (id),
  status public.business_status not null default 'prospect',
  contact_email extensions.citext,
  contact_phone text,
  whatsapp_number text,
  country text not null default 'NG' check (country ~ '^[A-Z]{2}$'),
  state_region text,
  city text,
  address_line text,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  onboarding_completed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index businesses_status_idx on public.businesses (status);
create index businesses_industry_idx on public.businesses (industry_id);
create index businesses_display_name_trgm_idx
  on public.businesses using gin (display_name extensions.gin_trgm_ops);

create trigger businesses_touch before update on public.businesses
  for each row execute function private.touch_updated_at();

-- Memberships: which users can act for which business, and how ---------------

create table public.business_memberships (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.membership_role not null,
  invited_by uuid references auth.users (id) on delete set null,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (business_id, user_id)
);

create index business_memberships_user_idx on public.business_memberships (user_id);
-- At most one owner per business. The service layer guarantees at least one.
create unique index business_memberships_one_owner_idx
  on public.business_memberships (business_id) where role = 'owner';

-- EDS staff ----------------------------------------------------------------------

create table public.staff_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  display_name text not null check (length(display_name) between 2 and 120),
  active boolean not null default true,
  mfa_required boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger staff_profiles_touch before update on public.staff_profiles
  for each row execute function private.touch_updated_at();

-- Impersonation ("view as customer") -----------------------------------------------

create table public.impersonation_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_user_id uuid not null references public.staff_profiles (user_id),
  business_id uuid not null references public.businesses (id) on delete cascade,
  reason text not null check (length(reason) >= 10),
  scope text not null check (scope in ('read_only', 'edit')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz,
  check (expires_at > started_at and expires_at <= started_at + interval '4 hours')
);

create index impersonation_sessions_active_idx
  on public.impersonation_sessions (staff_user_id, business_id)
  where ended_at is null;

-- Helper functions -------------------------------------------------------------
-- SECURITY DEFINER so that policies can read memberships and staff rows without
-- recursing into the RLS policies of those same tables. search_path is pinned.

-- True when the session completed multi-factor authentication (JWT aal = aal2).
create function private.session_is_mfa()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2';
$$;

-- Role of the current user if they are active staff. Staff who must use MFA
-- (the default) hold no staff privileges until the session reaches aal2.
create function private.staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select s.role
  from public.staff_profiles s
  where s.user_id = (select auth.uid())
    and s.active
    and (not s.mfa_required or private.session_is_mfa());
$$;

-- True when the current user is active staff with at least min_role.
create function private.is_staff(min_role public.staff_role default 'support')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.staff_role() >= min_role, false);
$$;

-- Business ids the current user may act for with at least min_role.
-- An active edit-scope impersonation session counts as 'editor' for that business.
create function private.my_business_ids(min_role public.membership_role default 'viewer')
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.business_id
  from public.business_memberships m
  where m.user_id = (select auth.uid())
    and m.accepted_at is not null
    and case min_role
          when 'viewer' then true
          when 'editor' then m.role in ('owner', 'editor')
          when 'owner' then m.role = 'owner'
        end
  union
  select i.business_id
  from public.impersonation_sessions i
  join public.staff_profiles s on s.user_id = i.staff_user_id and s.active
  where i.staff_user_id = (select auth.uid())
    and (not s.mfa_required or private.session_is_mfa())
    and i.scope = 'edit'
    and i.ended_at is null
    and i.expires_at > now()
    and min_role in ('viewer', 'editor');
$$;

create function private.has_business_role(
  target_business_id uuid,
  min_role public.membership_role default 'viewer'
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.my_business_ids(min_role) b where b = target_business_id
  );
$$;

grant execute on function private.session_is_mfa() to anon, authenticated, service_role;
grant execute on function private.staff_role() to anon, authenticated, service_role;
grant execute on function private.is_staff(public.staff_role) to anon, authenticated, service_role;
grant execute on function private.my_business_ids(public.membership_role)
  to anon, authenticated, service_role;
grant execute on function private.has_business_role(uuid, public.membership_role)
  to anon, authenticated, service_role;

-- Row Level Security ------------------------------------------------------------

alter table public.industries enable row level security;
alter table public.businesses enable row level security;
alter table public.business_memberships enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.impersonation_sessions enable row level security;

-- Industries: anyone may read active industries; administrators manage them.
create policy industries_read on public.industries
  for select to anon, authenticated
  using (active or (select private.is_staff('support')));
create policy industries_admin_insert on public.industries
  for insert to authenticated
  with check ((select private.is_staff('admin')));
create policy industries_admin_update on public.industries
  for update to authenticated
  using ((select private.is_staff('admin')))
  with check ((select private.is_staff('admin')));

-- Businesses: members read their own; staff read all. Owners and editors may update
-- profile columns only (column grants below). Creation, status changes and
-- deletion go through audited server functions.
create policy businesses_member_read on public.businesses
  for select to authenticated
  using (
    id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );
create policy businesses_member_update on public.businesses
  for update to authenticated
  using (id in (select private.my_business_ids('editor')))
  with check (id in (select private.my_business_ids('editor')));

revoke all on table public.businesses from anon;
revoke insert, update, delete on table public.businesses from authenticated;
grant update (
  display_name, legal_name, contact_email, contact_phone, whatsapp_number,
  state_region, city, address_line
) on table public.businesses to authenticated;

-- Memberships: users see their own rows; owners see all rows of their businesses;
-- staff see all. A user may only accept their own pending invitation.
create policy memberships_read on public.business_memberships
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or business_id in (select private.my_business_ids('owner'))
    or (select private.is_staff('support'))
  );
create policy memberships_accept_own on public.business_memberships
  for update to authenticated
  using (user_id = (select auth.uid()) and accepted_at is null)
  with check (user_id = (select auth.uid()));

revoke all on table public.business_memberships from anon;
revoke insert, update, delete on table public.business_memberships from authenticated;
grant update (accepted_at) on table public.business_memberships to authenticated;

-- Staff profiles: staff can see the staff directory; a user can see their own row.
create policy staff_profiles_read on public.staff_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff('support')));

revoke all on table public.staff_profiles from anon;
revoke insert, update, delete on table public.staff_profiles from authenticated;

-- Impersonation sessions: the staff member who started it, and super admins.
create policy impersonation_read on public.impersonation_sessions
  for select to authenticated
  using (
    staff_user_id = (select auth.uid())
    or (select private.is_staff('super_admin'))
  );

revoke all on table public.impersonation_sessions from anon;
revoke insert, update, delete on table public.impersonation_sessions from authenticated;

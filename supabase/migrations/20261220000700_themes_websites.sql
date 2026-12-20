-- Phase 2: the theme catalogue and the website content model (docs/04 sections 4 and 5,
-- docs/07). Content tables carry no theme-specific fields, which is what makes theme
-- switching safe. Decisions and deviations are recorded in ADR-0007.

create type public.website_status as enum (
  'draft', 'in_production', 'awaiting_domain', 'published', 'unpublished', 'suspended'
);
create type public.page_kind as enum ('standard', 'landing', 'legal');
create type public.content_status as enum ('draft', 'in_review', 'approved');
create type public.theme_tier as enum ('essential', 'premium', 'exclusive');
create type public.theme_status as enum ('draft', 'published', 'unpublished', 'retired');

-- Themes ------------------------------------------------------------------------

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 2 and 60),
  description text not null check (length(description) between 10 and 300),
  industry_id uuid not null references public.industries (id),
  tier public.theme_tier not null,
  status public.theme_status not null default 'draft',
  -- Premium and Exclusive themes are sold through the pricing engine.
  commercial_product_id uuid references public.commercial_products (id),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index themes_industry_idx on public.themes (industry_id, status);

create table public.theme_versions (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes (id),
  semver text not null check (semver ~ '^\d+\.\d+\.\d+$'),
  engine_version integer not null check (engine_version > 0),
  -- Generated from the theme package at release (docs/07 section 9).
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object'),
  status public.theme_status not null default 'draft',
  released_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (theme_id, semver)
);

create index theme_versions_status_idx on public.theme_versions (theme_id, status);

-- Theme rules. A null actor is trusted server code running as service_role (release
-- script, seeding); signed-in actors need the administrator role.
create function private.guard_theme()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'themes must be created as drafts' using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  if new.key <> old.key or new.tier <> old.tier or new.industry_id <> old.industry_id then
    raise exception 'a theme''s key, tier and industry cannot change; release a new theme instead'
      using errcode = 'check_violation';
  end if;

  if new.status is distinct from old.status then
    if (old.status, new.status) not in (
      ('draft', 'published'), ('published', 'unpublished'), ('unpublished', 'published'),
      ('published', 'retired'), ('unpublished', 'retired')
    ) then
      raise exception 'illegal theme status transition % -> %', old.status, new.status
        using errcode = 'check_violation';
    end if;
    if v_actor is not null and not private.is_staff('admin') then
      raise exception 'changing a theme''s status requires an administrator'
        using errcode = 'insufficient_privilege';
    end if;
    if new.status = 'published' and new.tier <> 'essential' and new.commercial_product_id is null then
      raise exception 'a % theme needs a commercial product before it can be published', new.tier
        using errcode = 'check_violation';
    end if;
    perform private.log_audit(
      'theme.status_change', null, 'theme', new.id::text,
      jsonb_build_object('key', old.key, 'status', old.status),
      jsonb_build_object('key', new.key, 'status', new.status));
  end if;
  return new;
end;
$$;

create trigger themes_guard before insert or update on public.themes
  for each row execute function private.guard_theme();
create trigger themes_touch before update on public.themes
  for each row execute function private.touch_updated_at();

-- Theme versions are immutable once released. Only their status moves.
create function private.guard_theme_version()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_theme public.themes;
  v_industry_key text;
begin
  select * into v_theme from public.themes where id = new.theme_id;
  select key into v_industry_key from public.industries where id = v_theme.industry_id;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'theme versions must be created as drafts' using errcode = 'insufficient_privilege';
    end if;
  else
    if new.theme_id <> old.theme_id then
      raise exception 'a theme version cannot move to another theme' using errcode = 'check_violation';
    end if;
    if old.status <> 'draft'
       and (new.manifest is distinct from old.manifest
            or new.semver <> old.semver
            or new.engine_version <> old.engine_version) then
      raise exception 'a released theme version is immutable; release a new version'
        using errcode = 'check_violation';
    end if;
    if new.status is distinct from old.status then
      if (old.status, new.status) not in (
        ('draft', 'published'), ('published', 'unpublished'), ('unpublished', 'published'),
        ('published', 'retired'), ('unpublished', 'retired')
      ) then
        raise exception 'illegal theme version status transition % -> %', old.status, new.status
          using errcode = 'check_violation';
      end if;
      if v_actor is not null and not private.is_staff('admin') then
        raise exception 'changing a theme version''s status requires an administrator'
          using errcode = 'insufficient_privilege';
      end if;
    end if;
  end if;

  -- The stored manifest must describe the row it belongs to.
  if new.manifest ->> 'key' is distinct from v_theme.key
     or new.manifest ->> 'version' is distinct from new.semver
     or new.manifest ->> 'tier' is distinct from v_theme.tier::text
     or new.manifest ->> 'industry' is distinct from v_industry_key
     or (new.manifest ->> 'engineVersion')::integer is distinct from new.engine_version then
    raise exception 'the manifest does not match the theme, version, tier, industry or engine version'
      using errcode = 'check_violation';
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'published' and old.status = 'draft' then
      new.released_at := now();
    end if;
    perform private.log_audit(
      'theme_version.status_change', null, 'theme_version', new.id::text,
      jsonb_build_object('theme', v_theme.key, 'semver', old.semver, 'status', old.status),
      jsonb_build_object('theme', v_theme.key, 'semver', new.semver, 'status', new.status));
  end if;
  return new;
end;
$$;

create trigger theme_versions_guard before insert or update on public.theme_versions
  for each row execute function private.guard_theme_version();
create trigger theme_versions_touch before update on public.theme_versions
  for each row execute function private.touch_updated_at();

-- Websites -----------------------------------------------------------------------

create table public.websites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses (id) on delete cascade,
  status public.website_status not null default 'draft',
  -- The draft theme, used for preview and editing.
  theme_version_id uuid not null references public.theme_versions (id),
  brand_settings jsonb not null default '{}'::jsonb check (jsonb_typeof(brand_settings) = 'object'),
  display_settings jsonb not null default '{}'::jsonb check (jsonb_typeof(display_settings) = 'object'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create index websites_theme_version_idx on public.websites (theme_version_id);

create trigger websites_touch before update on public.websites
  for each row execute function private.touch_updated_at();

-- A theme can only be selected when it is published, and a paid theme only when the
-- business holds its entitlement. This holds for every code path, including the
-- service role, so a bug in application code cannot hand out a paid theme.
create function private.guard_website_theme()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_version public.theme_versions;
  v_theme public.themes;
  v_entitlement jsonb;
begin
  if tg_op = 'UPDATE' then
    if new.business_id <> old.business_id then
      raise exception 'a website cannot move to another business' using errcode = 'check_violation';
    end if;
    if new.theme_version_id is not distinct from old.theme_version_id then
      return new;
    end if;
  end if;

  select * into v_version from public.theme_versions where id = new.theme_version_id;
  select * into v_theme from public.themes where id = v_version.theme_id;

  if v_version.status <> 'published' or v_theme.status <> 'published' then
    raise exception 'theme % is not available for selection', v_theme.key
      using errcode = 'check_violation';
  end if;

  if v_theme.tier <> 'essential' then
    v_entitlement := private.effective_entitlement(new.business_id, 'theme:' || v_theme.key);
    if not coalesce((v_entitlement ->> 'enabled')::boolean, false) then
      raise exception 'theme % requires a purchase', v_theme.key
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

create trigger websites_guard_theme before insert or update on public.websites
  for each row execute function private.guard_website_theme();

create table public.website_pages (
  id uuid primary key default gen_random_uuid(),
  website_id uuid not null,
  business_id uuid not null,
  kind public.page_kind not null default 'standard',
  -- '' is the home page.
  slug text not null check (slug ~ '^([a-z0-9]+(-[a-z0-9]+)*)?$' and length(slug) <= 64),
  title text not null check (length(title) between 1 and 120),
  -- Which industry blueprint slot the page fills; lets automation find it without slugs.
  blueprint_key text not null check (blueprint_key ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'),
  sort_order integer not null default 0,
  nav_visible boolean not null default true,
  seo_title text check (seo_title is null or length(seo_title) <= 70),
  seo_description text check (seo_description is null or length(seo_description) <= 170),
  content_status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (website_id, business_id) references public.websites (id, business_id) on delete cascade,
  unique (website_id, slug),
  unique (id, website_id, business_id)
);

create index website_pages_website_idx on public.website_pages (website_id, sort_order);
create index website_pages_business_idx on public.website_pages (business_id);

create trigger website_pages_touch before update on public.website_pages
  for each row execute function private.touch_updated_at();

create table public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null,
  website_id uuid not null,
  business_id uuid not null,
  section_type text not null check (section_type ~ '^[a-z][a-z0-9_]*$'),
  -- null means the theme's default variant.
  variant text check (variant is null or variant ~ '^[a-z][a-z0-9_]*$'),
  sort_order integer not null,
  visible boolean not null default true,
  -- Blueprint "required" sections cannot be removed by the customer.
  required boolean not null default false,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  -- Variants displaced by a theme fallback, so switching back can restore them.
  variant_history jsonb not null default '[]'::jsonb check (jsonb_typeof(variant_history) = 'array'),
  ai_generated boolean not null default false,
  -- Publication will require every section to be approved by the customer, so
  -- starter text can never go live by accident.
  customer_approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (page_id, website_id, business_id)
    references public.website_pages (id, website_id, business_id) on delete cascade
);

create index page_sections_page_idx on public.page_sections (page_id, sort_order);
create index page_sections_business_idx on public.page_sections (business_id);

create trigger page_sections_touch before update on public.page_sections
  for each row execute function private.touch_updated_at();

-- Public theme catalogue -------------------------------------------------------------
-- Published themes and the manifest of each one's latest published version. Owner
-- privileged by design: it is the only path for visitors to read theme data, and it
-- exposes nothing the public preview does not already show.
create view public.public_theme_catalogue
with (security_barrier = true)
as
select distinct on (t.id)
  t.id as theme_id,
  tv.id as theme_version_id,
  t.key,
  t.name,
  t.description,
  i.key as industry_key,
  t.tier,
  t.commercial_product_id,
  tv.semver,
  tv.engine_version,
  tv.manifest,
  tv.released_at
from public.themes t
join public.industries i on i.id = t.industry_id
join public.theme_versions tv on tv.theme_id = t.id
where t.status = 'published'
  and tv.status = 'published'
order by t.id, tv.released_at desc;

revoke all on public.public_theme_catalogue from anon, authenticated;
grant select on public.public_theme_catalogue to anon, authenticated, service_role;

-- Row Level Security -------------------------------------------------------------------

alter table public.themes enable row level security;
alter table public.theme_versions enable row level security;
alter table public.websites enable row level security;
alter table public.website_pages enable row level security;
alter table public.page_sections enable row level security;

-- Theme tables: EDS staff only. Visitors and customers read the catalogue view.
create policy themes_staff_read on public.themes
  for select to authenticated using ((select private.is_staff('support')));
create policy themes_admin_insert on public.themes
  for insert to authenticated with check ((select private.is_staff('admin')));
create policy themes_admin_update on public.themes
  for update to authenticated
  using ((select private.is_staff('admin')))
  with check ((select private.is_staff('admin')));

create policy theme_versions_staff_read on public.theme_versions
  for select to authenticated using ((select private.is_staff('support')));
create policy theme_versions_admin_insert on public.theme_versions
  for insert to authenticated with check ((select private.is_staff('admin')));
create policy theme_versions_admin_update on public.theme_versions
  for update to authenticated
  using ((select private.is_staff('admin')))
  with check ((select private.is_staff('admin')));

-- Website content: members read their own business; staff read all. Customers have
-- no write access in this phase (ADR-0007): the service layer writes after its own
-- role checks, and the Website Manager adds customer editing policies in Phase 3.
create policy websites_read on public.websites
  for select to authenticated
  using (business_id in (select private.my_business_ids('viewer')) or (select private.is_staff('support')));
create policy website_pages_read on public.website_pages
  for select to authenticated
  using (business_id in (select private.my_business_ids('viewer')) or (select private.is_staff('support')));
create policy page_sections_read on public.page_sections
  for select to authenticated
  using (business_id in (select private.my_business_ids('viewer')) or (select private.is_staff('support')));

revoke all on table public.themes, public.theme_versions from anon;
revoke delete on table public.themes, public.theme_versions from authenticated;
revoke all on table public.websites, public.website_pages, public.page_sections from anon;
revoke insert, update, delete on table public.websites, public.website_pages, public.page_sections
  from authenticated;

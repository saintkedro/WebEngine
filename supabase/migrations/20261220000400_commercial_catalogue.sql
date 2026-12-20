-- Central commercial catalogue and pricing engine storage.
--
-- Products say WHAT is sold and which features they grant. Price records say HOW
-- MUCH, in which currency, how often and from when. Published price records are
-- immutable; a change is a new version. No price is ever stored anywhere else.

create type public.product_category as enum (
  'core_package', 'premium_theme', 'additional_page', 'additional_landing_page',
  'payment_integration', 'booking_system', 'online_ordering', 'catalogue_enhancement',
  'business_email', 'hosting', 'domain_registration', 'domain_renewal',
  'maintenance', 'professional_service', 'integration', 'future_product'
);
create type public.pricing_model as enum ('flat', 'per_unit', 'tiered', 'volume', 'usage_based');
create type public.billing_interval as enum ('one_time', 'monthly', 'quarterly', 'biannual', 'annual');
create type public.price_status as enum (
  'draft', 'pending_approval', 'approved', 'published', 'superseded', 'archived'
);
create type public.feature_kind as enum ('boolean', 'limit', 'quantity');
create type public.grant_mode as enum ('set', 'add');

-- Platform settings (global, staff only) --------------------------------------

create table public.platform_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  value jsonb not null,
  description text,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger platform_settings_touch before update on public.platform_settings
  for each row execute function private.touch_updated_at();

insert into public.platform_settings (key, value, description) values
  ('pricing.require_four_eyes', 'true'::jsonb,
   'When true, a price version must be approved by a different person than the one who submitted it.'),
  ('pricing.default_quote_validity_hours', '168'::jsonb,
   'Default validity of a quotation in hours. Pending business decision D-13.');

create function private.setting_bool(p_key text, p_default boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value)::text::boolean from public.platform_settings where key = p_key), p_default);
$$;

grant execute on function private.setting_bool(text, boolean) to authenticated, service_role;

-- Feature definitions (what the platform can enforce) -------------------------

create table public.feature_definitions (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*(:[a-z0-9_-]+)?$'),
  kind public.feature_kind not null,
  description text not null,
  default_bool boolean,
  default_quantity integer check (default_quantity is null or default_quantity >= 0),
  expiry_behaviour text not null default 'retain_data_disable_feature'
    check (expiry_behaviour in (
      'retain_data_disable_feature', 'read_only', 'suspend_service', 'downgrade_to_limit'
    )),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'boolean') = (default_quantity is null))
);

create trigger feature_definitions_touch before update on public.feature_definitions
  for each row execute function private.touch_updated_at();

-- Commercial products -------------------------------------------------------------

create table public.commercial_products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^[A-Z0-9][A-Z0-9_-]{2,63}$'),
  name text not null check (length(name) between 2 and 120),
  description text,
  category public.product_category not null,
  status public.record_status not null default 'draft',
  is_addon boolean not null default false,
  is_recurring_capable boolean not null default false,
  min_quantity integer not null default 1 check (min_quantity >= 0),
  max_quantity integer check (max_quantity is null or max_quantity >= min_quantity),
  unit_label text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index commercial_products_category_idx on public.commercial_products (category, status);

create trigger commercial_products_touch before update on public.commercial_products
  for each row execute function private.touch_updated_at();

-- Components included in a bundle, shown at zero charge on quotes and orders
-- (for example first-year hosting and an eligible domain in the flagship package).
create table public.product_included_items (
  product_id uuid not null references public.commercial_products (id) on delete cascade,
  included_product_id uuid not null references public.commercial_products (id),
  quantity integer not null default 1 check (quantity > 0),
  notes text,
  primary key (product_id, included_product_id),
  check (product_id <> included_product_id)
);

create table public.product_feature_grants (
  product_id uuid not null references public.commercial_products (id) on delete cascade,
  feature_key text not null references public.feature_definitions (key),
  grant_mode public.grant_mode not null default 'set',
  bool_value boolean,
  quantity integer check (quantity is null or quantity >= 0),
  duration_months integer check (duration_months is null or duration_months > 0),
  primary key (product_id, feature_key),
  check (bool_value is not null or quantity is not null)
);

create table public.product_compatibility (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.commercial_products (id) on delete cascade,
  requires_feature_key text references public.feature_definitions (key),
  requires_product_id uuid references public.commercial_products (id),
  excludes_product_id uuid references public.commercial_products (id),
  industry_id uuid references public.industries (id),
  note text,
  check (num_nonnulls(requires_feature_key, requires_product_id, excludes_product_id, industry_id) = 1)
);

create index product_compatibility_product_idx on public.product_compatibility (product_id);

-- Tax and fee rules ---------------------------------------------------------------

create table public.tax_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rate_bps integer not null check (rate_bps between 0 and 10000),
  inclusive boolean not null,
  applies_to_category public.product_category,
  effective_from timestamptz not null,
  effective_to timestamptz check (effective_to is null or effective_to > effective_from),
  status public.record_status not null default 'draft',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.fee_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('payment_gateway', 'handling', 'other')),
  calc text not null check (calc in ('percentage', 'fixed', 'percentage_with_cap')),
  rate_bps integer check (rate_bps is null or rate_bps between 0 and 10000),
  fixed_minor bigint check (fixed_minor is null or fixed_minor >= 0),
  cap_minor bigint check (cap_minor is null or cap_minor >= 0),
  currency text check (currency is null or currency ~ '^[A-Z]{3}$'),
  -- Gateway charges are separate from EDS prices unless explicitly configured.
  passed_to_customer boolean not null default false,
  status public.record_status not null default 'draft',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Discounts -----------------------------------------------------------------------

create table public.discount_rules (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext unique,
  name text not null,
  type text not null check (type in ('percentage', 'fixed', 'bundle')),
  rate_bps integer check (rate_bps is null or rate_bps between 0 and 10000),
  amount_minor bigint check (amount_minor is null or amount_minor >= 0),
  currency text check (currency is null or currency ~ '^[A-Z]{3}$'),
  starts_at timestamptz not null,
  ends_at timestamptz check (ends_at is null or ends_at > starts_at),
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redemptions integer not null default 0 check (redemptions >= 0),
  per_business_limit integer check (per_business_limit is null or per_business_limit > 0),
  min_subtotal_minor bigint check (min_subtotal_minor is null or min_subtotal_minor >= 0),
  stackable boolean not null default false,
  status public.record_status not null default 'draft',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (type = 'percentage' and rate_bps is not null)
    or (type in ('fixed', 'bundle') and amount_minor is not null and currency is not null)
  )
);

create table public.discount_targets (
  discount_id uuid not null references public.discount_rules (id) on delete cascade,
  product_id uuid references public.commercial_products (id) on delete cascade,
  category public.product_category,
  check (num_nonnulls(product_id, category) = 1)
);

create unique index discount_targets_product_unique_idx
  on public.discount_targets (discount_id, product_id) where product_id is not null;
create unique index discount_targets_category_unique_idx
  on public.discount_targets (discount_id, category) where category is not null;

-- Price records -------------------------------------------------------------------

create table public.price_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.commercial_products (id),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  pricing_model public.pricing_model not null,
  amount_minor bigint not null check (amount_minor >= 0),
  -- For tiered and volume pricing: [{"up_to": 10, "unit_amount_minor": 100}, {"up_to": null, ...}]
  tiers jsonb check (tiers is null or jsonb_typeof(tiers) = 'array'),
  billing_interval public.billing_interval not null,
  renewal_amount_minor bigint check (renewal_amount_minor is null or renewal_amount_minor >= 0),
  tax_rule_id uuid references public.tax_rules (id),
  is_promotional boolean not null default false,
  effective_from timestamptz not null,
  effective_to timestamptz check (effective_to is null or effective_to > effective_from),
  version integer not null check (version > 0),
  status public.price_status not null default 'draft',
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  last_edited_by uuid references auth.users (id) on delete set null,
  submitted_by uuid references auth.users (id) on delete set null,
  approved_by uuid references auth.users (id) on delete set null,
  published_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (product_id, currency, billing_interval, version),
  check ((pricing_model in ('tiered', 'volume')) = (tiers is not null)),
  -- Two standard (non-promotional) prices on the official timeline may never overlap.
  constraint price_records_no_overlap exclude using gist (
    product_id with =,
    currency with =,
    billing_interval with =,
    tstzrange(effective_from, effective_to, '[)') with &&
  ) where (status in ('published', 'superseded') and not is_promotional)
);

create index price_records_lookup_idx
  on public.price_records (product_id, currency, billing_interval, effective_from desc)
  where status in ('published', 'superseded');

-- Lifecycle, immutability and approval rules for price records.
-- A null actor is trusted server code running as service_role (seeding, jobs);
-- every signed-in actor is held to the role and four-eyes rules.
create function private.guard_price_record()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_allowed boolean;
  v_frozen_old jsonb;
  v_frozen_new jsonb;
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'only draft price records can be deleted'
        using errcode = 'insufficient_privilege';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'price records must be created as drafts'
        using errcode = 'insufficient_privilege';
    end if;
    if v_actor is not null then
      new.created_by := v_actor;
    end if;
    new.last_edited_by := new.created_by;
    new.submitted_by := null;
    new.submitted_at := null;
    new.approved_by := null;
    new.approved_at := null;
    new.published_by := null;
    new.published_at := null;
    return new;
  end if;

  -- UPDATE
  new.updated_at := now();
  new.created_by := old.created_by;

  if new.status is distinct from old.status then
    v_allowed := (old.status, new.status) in (
      ('draft', 'pending_approval'), ('draft', 'archived'),
      ('pending_approval', 'approved'), ('pending_approval', 'draft'),
      ('approved', 'published'), ('approved', 'draft'),
      ('published', 'superseded'), ('published', 'archived'),
      ('superseded', 'archived')
    );
    if not v_allowed then
      raise exception 'illegal price status transition % -> %', old.status, new.status
        using errcode = 'check_violation';
    end if;
  end if;

  -- Beyond draft editing, submission and withdrawal, changes need a super admin.
  if v_actor is not null
     and old.status <> 'draft'
     and (old.status, new.status) is distinct from ('pending_approval', 'draft')
     and not private.is_staff('super_admin') then
    raise exception 'changing a % price record requires super_admin', old.status
      using errcode = 'insufficient_privilege';
  end if;

  -- Commercial content: everything except workflow bookkeeping.
  v_frozen_old := to_jsonb(old) - array[
    'status', 'effective_to', 'last_edited_by', 'submitted_by', 'submitted_at', 'approved_by',
    'approved_at', 'published_by', 'published_at', 'updated_at'];
  v_frozen_new := to_jsonb(new) - array[
    'status', 'effective_to', 'last_edited_by', 'submitted_by', 'submitted_at', 'approved_by',
    'approved_at', 'published_by', 'published_at', 'updated_at'];

  if old.status = 'draft' then
    if v_frozen_new is distinct from v_frozen_old
       or new.effective_to is distinct from old.effective_to then
      new.last_edited_by := coalesce(v_actor, old.last_edited_by);
    else
      new.last_edited_by := old.last_edited_by;
    end if;
  end if;

  if new.status = 'draft' and old.status <> 'draft' then
    new.submitted_by := null;
    new.submitted_at := null;
    new.approved_by := null;
    new.approved_at := null;
  end if;

  if new.status = 'pending_approval' and old.status = 'draft' then
    new.submitted_by := v_actor;
    new.submitted_at := now();
  end if;

  if new.status = 'approved' and old.status = 'pending_approval' then
    new.approved_by := v_actor;
    new.approved_at := now();
    if v_actor is not null
       and private.setting_bool('pricing.require_four_eyes', true)
       and v_actor in (old.created_by, old.last_edited_by, old.submitted_by) then
      raise exception 'four-eyes rule: a price cannot be approved by its author or submitter'
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  if new.status = 'published' and old.status = 'approved' then
    new.published_by := v_actor;
    new.published_at := now();
  end if;

  -- Once a record has left draft, its commercial content is frozen. A published or
  -- superseded record may only gain an effective_to (when a newer version replaces it).
  if old.status <> 'draft' then
    if v_frozen_new is distinct from v_frozen_old
       or new.last_edited_by is distinct from old.last_edited_by then
      raise exception 'price record % is frozen; create a new version instead', old.id
        using errcode = 'insufficient_privilege';
    end if;
    if new.effective_to is distinct from old.effective_to
       and (old.status not in ('published', 'superseded')
            or (old.effective_to is not null and new.effective_to > old.effective_to)) then
      raise exception 'effective_to can only be shortened on a published price record'
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  return new;
end;
$$;

create trigger price_records_guard
  before insert or update or delete on public.price_records
  for each row execute function private.guard_price_record();

-- Publishes an approved price record. If it is a standard price, the currently
-- open-ended standard price for the same product, currency and interval is closed
-- at the new effective_from and marked superseded. Atomic.
create function private.publish_price_record(p_price_record_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_new public.price_records;
  v_old public.price_records;
begin
  select * into v_new from public.price_records where id = p_price_record_id for update;
  if not found then
    raise exception 'price record % not found', p_price_record_id using errcode = 'no_data_found';
  end if;
  if v_new.status <> 'approved' then
    raise exception 'price record % must be approved before publication', p_price_record_id
      using errcode = 'check_violation';
  end if;

  if not v_new.is_promotional then
    -- Serialise publications per product line.
    perform 1 from public.commercial_products where id = v_new.product_id for update;

    select * into v_old
      from public.price_records
     where product_id = v_new.product_id
       and currency = v_new.currency
       and billing_interval = v_new.billing_interval
       and not is_promotional
       and status = 'published'
       and effective_to is null
       and id <> v_new.id
     for update;

    if found then
      if v_old.effective_from >= v_new.effective_from then
        raise exception 'new price must take effect after the current price (% >= %)',
          v_old.effective_from, v_new.effective_from using errcode = 'check_violation';
      end if;
      update public.price_records
         set effective_to = v_new.effective_from, status = 'superseded'
       where id = v_old.id;
    end if;
  end if;

  update public.price_records set status = 'published' where id = v_new.id;

  perform private.log_audit(
    'price.publish', null, 'price_record', v_new.id::text,
    case when v_old.id is null then null else to_jsonb(v_old) end,
    to_jsonb(v_new)
  );
end;
$$;

grant execute on function private.publish_price_record(uuid) to authenticated, service_role;

-- Resolves the effective price for a product line at a point in time.
-- A promotional price active at that time takes precedence over the standard price.
create function private.resolve_price(
  p_product_id uuid,
  p_currency text,
  p_interval public.billing_interval,
  p_at timestamptz default now()
)
returns public.price_records
language sql
stable
security definer
set search_path = ''
as $$
  select pr.*
    from public.price_records pr
   where pr.product_id = p_product_id
     and pr.currency = p_currency
     and pr.billing_interval = p_interval
     and pr.status in ('published', 'superseded')
     and pr.effective_from <= p_at
     and (pr.effective_to is null or pr.effective_to > p_at)
   order by pr.is_promotional desc, pr.effective_from desc
   limit 1;
$$;

grant execute on function private.resolve_price(uuid, text, public.billing_interval, timestamptz)
  to service_role;

-- Public price list: currently effective prices of active products, without
-- internal columns. Deliberately owner-privileged so anonymous visitors can read
-- it without any access to the underlying catalogue tables.
create view public.public_price_list
with (security_barrier = true)
as
select distinct on (p.id, pr.currency, pr.billing_interval)
  p.id as product_id,
  p.sku,
  p.name,
  p.description,
  p.category,
  p.is_addon,
  p.unit_label,
  pr.id as price_record_id,
  pr.currency,
  pr.pricing_model,
  pr.amount_minor,
  pr.tiers,
  pr.billing_interval,
  pr.renewal_amount_minor,
  pr.is_promotional,
  pr.effective_to as price_valid_until
from public.commercial_products p
join public.price_records pr on pr.product_id = p.id
where p.status = 'active'
  and pr.status in ('published', 'superseded')
  and pr.effective_from <= now()
  and (pr.effective_to is null or pr.effective_to > now())
order by p.id, pr.currency, pr.billing_interval, pr.is_promotional desc, pr.effective_from desc;

revoke all on public.public_price_list from anon, authenticated;
grant select on public.public_price_list to anon, authenticated, service_role;

-- Row Level Security: the commercial tables are EDS staff territory. Customers and
-- visitors read prices only through public_price_list and server-computed quotes.

alter table public.platform_settings enable row level security;
alter table public.feature_definitions enable row level security;
alter table public.commercial_products enable row level security;
alter table public.product_included_items enable row level security;
alter table public.product_feature_grants enable row level security;
alter table public.product_compatibility enable row level security;
alter table public.tax_rules enable row level security;
alter table public.fee_rules enable row level security;
alter table public.discount_rules enable row level security;
alter table public.discount_targets enable row level security;
alter table public.price_records enable row level security;

create policy platform_settings_staff_read on public.platform_settings
  for select to authenticated using ((select private.is_staff('support')));
create policy platform_settings_super_admin_write on public.platform_settings
  for update to authenticated
  using ((select private.is_staff('super_admin')))
  with check ((select private.is_staff('super_admin')));

create policy feature_definitions_read on public.feature_definitions
  for select to authenticated using (true);

do $$
declare
  t text;
begin
  foreach t in array array[
    'feature_definitions', 'commercial_products', 'product_included_items',
    'product_feature_grants', 'product_compatibility', 'tax_rules', 'fee_rules',
    'discount_rules', 'discount_targets', 'price_records'
  ] loop
    if t <> 'feature_definitions' then
      execute format(
        'create policy %I on public.%I for select to authenticated using ((select private.is_staff(''admin'')))',
        t || '_admin_read', t);
    end if;
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select private.is_staff(''admin'')))',
      t || '_admin_insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select private.is_staff(''admin''))) with check ((select private.is_staff(''admin'')))',
      t || '_admin_update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select private.is_staff(''admin'')))',
      t || '_admin_delete', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end;
$$;

revoke all on table public.platform_settings from anon;
revoke insert, delete on table public.platform_settings from authenticated;

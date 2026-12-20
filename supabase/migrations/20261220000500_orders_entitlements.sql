-- Quotations, orders with immutable snapshots, and feature entitlements.
-- Payments (Paystack) are added in Phase 6; this migration only provides the
-- structures that entitlements must trace back to.

create type public.quote_status as enum ('open', 'accepted', 'expired', 'superseded', 'cancelled');
create type public.order_status as enum (
  'pending_payment', 'paid', 'provisioning', 'fulfilled',
  'partially_refunded', 'refunded', 'cancelled', 'failed'
);
create type public.entitlement_status as enum ('active', 'expired', 'revoked', 'suspended');

-- Quotes ---------------------------------------------------------------------------

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete cascade,
  session_token_hash text,
  status public.quote_status not null default 'open',
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  valid_until timestamptz not null,
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  fees_minor bigint not null default 0 check (fees_minor >= 0),
  total_due_now_minor bigint not null check (total_due_now_minor >= 0),
  recurring_summary jsonb not null default '[]'::jsonb,
  pricing_engine_version text not null,
  calculation_hash text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (business_id is not null or session_token_hash is not null)
);

create index quotes_business_idx on public.quotes (business_id, created_at desc);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  product_id uuid not null references public.commercial_products (id),
  price_record_id uuid not null references public.price_records (id),
  quantity integer not null check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  line_subtotal_minor bigint not null check (line_subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  billing_interval public.billing_interval not null,
  snapshot jsonb not null
);

create index quote_items_quote_idx on public.quote_items (quote_id);

-- Orders ---------------------------------------------------------------------------

create sequence public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default ('EDS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 7, '0')),
  business_id uuid not null references public.businesses (id),
  quote_id uuid references public.quotes (id),
  status public.order_status not null default 'pending_payment',
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  fees_minor bigint not null default 0 check (fees_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  totals_snapshot jsonb not null,
  placed_at timestamptz not null default now(),
  paid_at timestamptz,
  fulfilled_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create index orders_business_idx on public.orders (business_id, placed_at desc);

-- Amounts and snapshots of a placed order never change.
create function private.guard_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'orders cannot be deleted' using errcode = 'insufficient_privilege';
  end if;
  if (new.business_id, new.quote_id, new.currency, new.subtotal_minor, new.discount_minor,
      new.tax_minor, new.fees_minor, new.total_minor, new.totals_snapshot, new.placed_at,
      new.order_number)
     is distinct from
     (old.business_id, old.quote_id, old.currency, old.subtotal_minor, old.discount_minor,
      old.tax_minor, old.fees_minor, old.total_minor, old.totals_snapshot, old.placed_at,
      old.order_number) then
    raise exception 'order % is immutable except for status and fulfilment dates', old.id
      using errcode = 'insufficient_privilege';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_guard before update or delete on public.orders
  for each row execute function private.guard_order();

create table public.order_line_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  product_id uuid not null references public.commercial_products (id),
  -- Product name, sku, category and feature grants exactly as sold.
  product_snapshot jsonb not null check (jsonb_typeof(product_snapshot) = 'object'),
  -- The price record, discount and tax details exactly as charged.
  price_snapshot jsonb not null check (jsonb_typeof(price_snapshot) = 'object'),
  quantity integer not null check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  billing_interval public.billing_interval not null,
  renewal_amount_minor bigint check (renewal_amount_minor is null or renewal_amount_minor >= 0),
  renews_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, business_id),
  foreign key (order_id, business_id) references public.orders (id, business_id)
);

create index order_line_items_order_idx on public.order_line_items (order_id);

create trigger order_line_items_immutable
  before update or delete on public.order_line_items
  for each row execute function private.reject_mutation();

-- Entitlements ---------------------------------------------------------------------

create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  feature_key text not null references public.feature_definitions (key),
  grant_mode public.grant_mode not null default 'set',
  bool_value boolean,
  quantity integer check (quantity is null or quantity >= 0),
  status public.entitlement_status not null default 'active',
  valid_from timestamptz not null default now(),
  valid_until timestamptz check (valid_until is null or valid_until > valid_from),
  source_type text not null check (source_type in ('line_item', 'subscription', 'admin_grant')),
  source_line_item_id uuid,
  source_reference text,
  granted_by uuid references auth.users (id) on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (bool_value is not null or quantity is not null),
  check (source_type <> 'line_item' or source_line_item_id is not null),
  check (source_type <> 'admin_grant' or (reason is not null and granted_by is not null)),
  foreign key (source_line_item_id, business_id)
    references public.order_line_items (id, business_id)
);

create index entitlements_lookup_idx on public.entitlements (business_id, feature_key, status);
-- One grant per feature per paid line: makes activation idempotent.
create unique index entitlements_line_item_feature_idx
  on public.entitlements (source_line_item_id, feature_key)
  where source_line_item_id is not null;

create trigger entitlements_touch before update on public.entitlements
  for each row execute function private.touch_updated_at();

create table public.entitlement_events (
  id bigint generated always as identity primary key,
  entitlement_id uuid not null references public.entitlements (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  event text not null check (event in ('granted', 'adjusted', 'expired', 'revoked', 'suspended', 'reactivated')),
  actor_user_id uuid,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index entitlement_events_business_idx on public.entitlement_events (business_id, created_at desc);

create trigger entitlement_events_append_only
  before update or delete on public.entitlement_events
  for each row execute function private.reject_mutation();

create function private.record_entitlement_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event text;
begin
  if tg_op = 'INSERT' then
    v_event := 'granted';
  elsif new.status is distinct from old.status then
    v_event := case new.status
      when 'expired' then 'expired'
      when 'revoked' then 'revoked'
      when 'suspended' then 'suspended'
      when 'active' then 'reactivated'
    end;
  else
    v_event := 'adjusted';
  end if;

  insert into public.entitlement_events (entitlement_id, business_id, event, actor_user_id, payload)
  values (new.id, new.business_id, v_event, (select auth.uid()),
          jsonb_build_object('status', new.status, 'bool_value', new.bool_value,
                             'quantity', new.quantity, 'valid_until', new.valid_until));
  return new;
end;
$$;

create trigger entitlements_events
  after insert or update on public.entitlements
  for each row execute function private.record_entitlement_event();

-- Effective value of a feature for a business: combines all active, unexpired grants.
-- boolean: any true grant. limit/quantity: highest 'set' grant (or the feature
-- default) plus the sum of 'add' grants.
create function private.effective_entitlement(p_business_id uuid, p_feature_key text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_feature public.feature_definitions;
  v_bool boolean;
  v_set integer;
  v_add integer;
begin
  if (select auth.uid()) is not null
     and not private.is_staff('support')
     and not private.has_business_role(p_business_id, 'viewer') then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;

  select * into v_feature from public.feature_definitions where key = p_feature_key;
  if not found then
    raise exception 'unknown feature %', p_feature_key using errcode = 'invalid_parameter_value';
  end if;

  select bool_or(e.bool_value),
         max(e.quantity) filter (where e.grant_mode = 'set'),
         coalesce(sum(e.quantity) filter (where e.grant_mode = 'add'), 0)
    into v_bool, v_set, v_add
    from public.entitlements e
   where e.business_id = p_business_id
     and e.feature_key = p_feature_key
     and e.status = 'active'
     and e.valid_from <= now()
     and (e.valid_until is null or e.valid_until > now());

  if v_feature.kind = 'boolean' then
    return jsonb_build_object(
      'feature', p_feature_key, 'kind', 'boolean',
      'enabled', coalesce(v_bool, v_feature.default_bool, false));
  end if;

  return jsonb_build_object(
    'feature', p_feature_key, 'kind', v_feature.kind,
    'quantity', coalesce(v_set, v_feature.default_quantity, 0) + v_add);
end;
$$;

grant execute on function private.effective_entitlement(uuid, text)
  to authenticated, service_role;

-- Grants the entitlements recorded in a paid order line's product snapshot.
-- Idempotent. Service role only (called after backend payment verification).
create function private.grant_entitlements_for_line_item(p_line_item_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_line public.order_line_items;
  v_order_status public.order_status;
  v_grant jsonb;
  v_count integer := 0;
  v_valid_until timestamptz;
begin
  select * into v_line from public.order_line_items where id = p_line_item_id;
  if not found then
    raise exception 'line item % not found', p_line_item_id using errcode = 'no_data_found';
  end if;

  select status into v_order_status from public.orders where id = v_line.order_id;
  if v_order_status is null or v_order_status not in ('paid', 'provisioning', 'fulfilled') then
    raise exception 'order for line item % is not paid (status %)', p_line_item_id, v_order_status
      using errcode = 'check_violation';
  end if;

  for v_grant in
    select value from jsonb_array_elements(coalesce(v_line.product_snapshot -> 'grants', '[]'::jsonb))
  loop
    v_valid_until := case
      when (v_grant ->> 'duration_months') is null then null
      else now() + make_interval(months => (v_grant ->> 'duration_months')::integer)
    end;

    insert into public.entitlements (
      business_id, feature_key, grant_mode, bool_value, quantity, valid_until,
      source_type, source_line_item_id
    ) values (
      v_line.business_id,
      v_grant ->> 'feature_key',
      coalesce((v_grant ->> 'grant_mode')::public.grant_mode, 'set'),
      (v_grant ->> 'bool_value')::boolean,
      case when v_grant ->> 'quantity' is null then null
           else (v_grant ->> 'quantity')::integer * v_line.quantity end,
      v_valid_until,
      'line_item',
      v_line.id
    )
    on conflict (source_line_item_id, feature_key) where source_line_item_id is not null
    do nothing;

    if found then
      v_count := v_count + 1;
    end if;
  end loop;

  perform private.log_audit(
    'entitlement.grant_from_line_item', v_line.business_id, 'order_line_item', v_line.id::text,
    null, jsonb_build_object('granted', v_count)
  );

  return v_count;
end;
$$;

revoke execute on function private.grant_entitlements_for_line_item(uuid) from authenticated, anon;
grant execute on function private.grant_entitlements_for_line_item(uuid) to service_role;

-- Row Level Security -----------------------------------------------------------------
-- Customers can read their own commercial records. All writes happen in server code
-- (service role) after validation and payment verification.

alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_line_items enable row level security;
alter table public.entitlements enable row level security;
alter table public.entitlement_events enable row level security;

create policy quotes_read on public.quotes
  for select to authenticated
  using (
    business_id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );

create policy quote_items_read on public.quote_items
  for select to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id));

create policy orders_read on public.orders
  for select to authenticated
  using (
    business_id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );

create policy order_line_items_read on public.order_line_items
  for select to authenticated
  using (
    business_id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );

create policy entitlements_read on public.entitlements
  for select to authenticated
  using (
    business_id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );

create policy entitlement_events_read on public.entitlement_events
  for select to authenticated
  using (
    business_id in (select private.my_business_ids('viewer'))
    or (select private.is_staff('support'))
  );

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

revoke all on sequence public.order_number_seq from anon, authenticated;

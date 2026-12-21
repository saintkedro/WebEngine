-- Advertised offer (ADR-0009 decision 3, D-58).
--
-- The public price list used to show every active product with a published price,
-- add-ons included. The EDS website must show the advertised offer only: add-ons and
-- custom work are quoted by staff. A product is publicly listed when it is active,
-- has a currently effective published price AND is marked as advertised. Ending an
-- offer is a data change: set the product inactive, or clear the flag.

alter table public.commercial_products
  add column is_advertised boolean not null default false;

-- Add-ons are never advertised: they are quoted by staff.
alter table public.commercial_products
  add constraint commercial_products_advertised_not_addon
  check (not (is_advertised and is_addon));

-- Flag changes are audited with the acting staff member (or 'system' for seed and
-- migrations). Only the flag is audited here; price changes have their own trail.
create function private.audit_product_advertising()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_advertised then
      perform private.log_audit(
        'offer.advertise', null, 'commercial_product', new.id::text, null,
        jsonb_build_object('sku', new.sku, 'is_advertised', true)
      );
    end if;
  elsif new.is_advertised is distinct from old.is_advertised then
    perform private.log_audit(
      case when new.is_advertised then 'offer.advertise' else 'offer.unadvertise' end,
      null, 'commercial_product', new.id::text,
      jsonb_build_object('sku', old.sku, 'is_advertised', old.is_advertised),
      jsonb_build_object('sku', new.sku, 'is_advertised', new.is_advertised)
    );
  end if;
  return null;
end;
$$;

create trigger commercial_products_advertising_audit
  after insert or update on public.commercial_products
  for each row execute function private.audit_product_advertising();

-- Same columns as before, one more condition. CREATE OR REPLACE keeps the grants.
create or replace view public.public_price_list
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
  and p.is_advertised
  and pr.status in ('published', 'superseded')
  and pr.effective_from <= now()
  and (pr.effective_to is null or pr.effective_to > now())
order by p.id, pr.currency, pr.billing_interval, pr.is_promotional desc, pr.effective_from desc;

-- One-time continuity step: until now the active core package was the public offer
-- (the homepage listed it), so keep it advertised. The seed never overrides existing
-- products, so it cannot do this. On a fresh database no row matches. The trigger
-- above records it in the audit trail as a system action.
update public.commercial_products
   set is_advertised = true
 where category = 'core_package'
   and status = 'active'
   and not is_addon;

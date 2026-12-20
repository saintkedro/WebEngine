-- Append-only audit trail, plus the audited server functions for tenant creation
-- and staff impersonation.

create table audit.audit_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_user_id uuid,
  actor_type text not null check (actor_type in ('customer', 'staff', 'system')),
  business_id uuid,
  action text not null check (action ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'),
  entity_type text,
  entity_id text,
  before jsonb,
  after jsonb,
  request_id text,
  impersonation_session_id uuid
);

create index audit_events_business_idx on audit.audit_events (business_id, occurred_at desc);
create index audit_events_actor_idx on audit.audit_events (actor_user_id, occurred_at desc);
create index audit_events_action_idx on audit.audit_events (action, occurred_at desc);

create trigger audit_events_append_only
  before update or delete on audit.audit_events
  for each row execute function private.reject_mutation();

alter table audit.audit_events enable row level security;

create policy audit_events_read on audit.audit_events
  for select to authenticated
  using (
    (select private.is_staff('admin'))
    or business_id in (select private.my_business_ids('owner'))
  );

revoke all on table audit.audit_events from anon, authenticated;
grant select on table audit.audit_events to authenticated;
grant select, insert on table audit.audit_events to service_role;

-- Writes an audit event. Actor is derived from the session, never passed in.
create function private.log_audit(
  p_action text,
  p_business_id uuid default null,
  p_entity_type text default null,
  p_entity_id text default null,
  p_before jsonb default null,
  p_after jsonb default null,
  p_request_id text default null,
  p_impersonation_session_id uuid default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_actor_type text;
  v_id bigint;
begin
  v_actor_type := case
    when v_actor is null then 'system'
    when private.is_staff('support') then 'staff'
    else 'customer'
  end;

  if v_actor_type = 'customer'
     and p_business_id is not null
     and not private.has_business_role(p_business_id, 'editor') then
    raise exception 'not permitted to record events for business %', p_business_id
      using errcode = 'insufficient_privilege';
  end if;

  insert into audit.audit_events (
    actor_user_id, actor_type, business_id, action, entity_type, entity_id,
    before, after, request_id, impersonation_session_id
  ) values (
    v_actor, v_actor_type, p_business_id, p_action, p_entity_type, p_entity_id,
    p_before, p_after, p_request_id, p_impersonation_session_id
  )
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function private.log_audit(text, uuid, text, text, jsonb, jsonb, text, uuid)
  to authenticated, service_role;

-- Creates a business with the calling user as its owner. Used by onboarding.
create function private.create_business_for_current_user(
  p_display_name text,
  p_slug text,
  p_industry_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_industry uuid;
  v_business uuid;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = 'insufficient_privilege';
  end if;

  if p_industry_key is not null then
    select id into v_industry from public.industries where key = p_industry_key and active;
    if v_industry is null then
      raise exception 'unknown industry %', p_industry_key using errcode = 'invalid_parameter_value';
    end if;
  end if;

  insert into public.businesses (display_name, slug, industry_id, created_by)
  values (p_display_name, lower(p_slug), v_industry, v_user)
  returning id into v_business;

  insert into public.business_memberships (business_id, user_id, role, invited_by, accepted_at)
  values (v_business, v_user, 'owner', v_user, now());

  perform private.log_audit(
    'business.create', v_business, 'business', v_business::text, null,
    jsonb_build_object('display_name', p_display_name, 'slug', lower(p_slug), 'industry', p_industry_key)
  );

  return v_business;
end;
$$;

grant execute on function private.create_business_for_current_user(text, text, text)
  to authenticated;

-- Starts a time-bound impersonation session for the calling staff member.
-- Support and operators may only view; edit scope needs admin or above.
create function private.start_impersonation(
  p_business_id uuid,
  p_reason text,
  p_scope text default 'read_only',
  p_minutes integer default 30
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_role public.staff_role := private.staff_role();
  v_session uuid;
begin
  if v_role is null then
    raise exception 'staff access required' using errcode = 'insufficient_privilege';
  end if;
  if p_scope = 'edit' and v_role < 'admin' then
    raise exception 'edit impersonation requires admin role' using errcode = 'insufficient_privilege';
  end if;
  if p_minutes < 1 or p_minutes > 240 then
    raise exception 'session length must be between 1 and 240 minutes'
      using errcode = 'invalid_parameter_value';
  end if;

  insert into public.impersonation_sessions (staff_user_id, business_id, reason, scope, expires_at)
  values (v_user, p_business_id, p_reason, p_scope, now() + make_interval(mins => p_minutes))
  returning id into v_session;

  perform private.log_audit(
    'impersonation.start', p_business_id, 'impersonation_session', v_session::text, null,
    jsonb_build_object('scope', p_scope, 'minutes', p_minutes, 'reason', p_reason),
    null, v_session
  );

  return v_session;
end;
$$;

create function private.end_impersonation(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
begin
  update public.impersonation_sessions
     set ended_at = now()
   where id = p_session_id
     and staff_user_id = (select auth.uid())
     and ended_at is null
  returning business_id into v_business;

  if v_business is null then
    raise exception 'no active session %', p_session_id using errcode = 'no_data_found';
  end if;

  perform private.log_audit(
    'impersonation.end', v_business, 'impersonation_session', p_session_id::text,
    null, null, null, p_session_id
  );
end;
$$;

grant execute on function private.start_impersonation(uuid, text, text, integer) to authenticated;
grant execute on function private.end_impersonation(uuid) to authenticated;

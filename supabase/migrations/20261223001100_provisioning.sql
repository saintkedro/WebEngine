-- Provisioning (Phase 3 step 3; ADR-0009 decisions 2 and 8; D-56).
--
-- EDS staff create the client's business from a project and record the owner
-- invitation. Owners arrive by invitation only: the self-service business creation
-- used by the old public sign-up is removed. Staff may provision before the project
-- is funded (D-56); the Funded gate in transition_project still blocks generation and
-- publication until a verified payment or deposit.
--
-- An invitation is accepted by signing in with the invited email address. The secret
-- is the Supabase Auth invitation link itself, so no token is stored here.

drop function private.create_business_for_current_user(text, text, text);

create type public.invitation_status as enum ('recorded', 'sent', 'accepted', 'revoked');

create table public.business_invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  project_id uuid references public.projects (id),
  email extensions.citext not null
    check (length(email::text) <= 254 and email::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Owner only for now. Owner-invited team members (staff_accounts add-on) extend this later.
  role public.membership_role not null default 'owner' check (role = 'owner'),
  -- recorded: saved, no email confirmed sent. sent: Supabase Auth accepted the invitation email.
  status public.invitation_status not null default 'recorded',
  send_count integer not null default 0 check (send_count >= 0),
  last_sent_at timestamptz,
  last_delivery_outcome text check (last_delivery_outcome in ('sent', 'existing_account', 'failed')),
  last_delivery_detail text check (last_delivery_detail is null or length(last_delivery_detail) <= 200),
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  revoke_reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'accepted') = (accepted_at is not null)),
  check ((status = 'revoked') = (revoked_at is not null)),
  check (status <> 'revoked' or length(btrim(coalesce(revoke_reason, ''))) >= 5)
);

create index business_invitations_business_idx on public.business_invitations (business_id, created_at desc);
create index business_invitations_open_email_idx on public.business_invitations (email)
  where status in ('recorded', 'sent');
create unique index business_invitations_one_open_owner_idx on public.business_invitations (business_id)
  where role = 'owner' and status in ('recorded', 'sent');

create trigger business_invitations_touch before update on public.business_invitations
  for each row execute function private.touch_updated_at();

-- New timeline events for provisioning and invitations.
alter table public.project_events drop constraint project_events_kind_check;
alter table public.project_events add constraint project_events_kind_check check (kind in (
  'created', 'transition', 'owner_changed', 'business_linked', 'funded', 'hold', 'resume',
  'task_added', 'task_assigned', 'task_completed', 'task_cancelled', 'approval',
  'business_provisioned', 'invitation_sent', 'owner_joined'
));

-- Internal: records an open owner invitation. No API grants; callers check the actor.
create function private.issue_owner_invitation(p_business_id uuid, p_project_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.business_invitations (business_id, project_id, email, role, created_by)
  values (p_business_id, p_project_id, lower(btrim(p_email))::extensions.citext, 'owner', (select auth.uid()))
  returning id into v_id;

  perform private.log_audit(
    'invitation.issue', p_business_id, 'business_invitation', v_id::text, null,
    jsonb_build_object('role', 'owner', 'project', p_project_id)
  );
  return v_id;
end;
$$;

-- Creates the client's business for a project, links it, and records the owner
-- invitation. Operators and above. Allowed before funding (D-56), and audited as early.
create function private.provision_business(
  p_project_id uuid,
  p_display_name text,
  p_slug text,
  p_industry_key text,
  p_owner_email text,
  p_contact_email text default null,
  p_contact_phone text default null,
  p_whatsapp_number text default null,
  p_city text default null,
  p_state_region text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
  v_industry uuid;
  v_business uuid;
  v_invitation uuid;
  v_early boolean;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can provision a business' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_project.closed_at is not null then
    raise exception 'project % is closed', v_project.reference using errcode = 'check_violation';
  end if;
  if v_project.business_id is not null then
    raise exception 'project % already has a business', v_project.reference using errcode = 'check_violation';
  end if;
  select id into v_industry from public.industries where key = p_industry_key and active;
  if v_industry is null then
    raise exception 'unknown industry %', p_industry_key using errcode = 'invalid_parameter_value';
  end if;

  insert into public.businesses
    (display_name, slug, industry_id, contact_email, contact_phone, whatsapp_number, city, state_region, created_by)
  values
    (btrim(p_display_name), lower(btrim(p_slug)), v_industry,
     nullif(btrim(coalesce(p_contact_email, '')), '')::extensions.citext,
     nullif(btrim(coalesce(p_contact_phone, '')), ''), nullif(btrim(coalesce(p_whatsapp_number, '')), ''),
     nullif(btrim(coalesce(p_city, '')), ''), nullif(btrim(coalesce(p_state_region, '')), ''), v_uid)
  returning id into v_business;

  v_early := v_project.funded_at is null;
  perform set_config('eds.project_op', 'link_business', true);
  update public.projects set business_id = v_business where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload)
  values (p_project_id, 'business_provisioned', v_uid, 'staff',
          jsonb_build_object('business_id', v_business, 'industry', p_industry_key, 'early', v_early));
  perform set_config('eds.project_op', '', true);

  v_invitation := private.issue_owner_invitation(v_business, p_project_id, p_owner_email);

  perform private.log_audit(
    'business.provision', v_business, 'business', v_business::text, null,
    jsonb_build_object('project', p_project_id, 'display_name', btrim(p_display_name),
                       'slug', lower(btrim(p_slug)), 'industry', p_industry_key,
                       'invitation', v_invitation, 'early', v_early)
  );
  return v_business;
end;
$$;

-- Replaces the open owner invitation, for a corrected email address. Operators and above.
create function private.reissue_owner_invitation(p_business_id uuid, p_email text, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project uuid;
begin
  if (select auth.uid()) is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can reissue an invitation' using errcode = 'insufficient_privilege';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then
    raise exception 'reissuing an invitation requires a reason';
  end if;
  perform 1 from public.businesses where id = p_business_id for update;
  if not found then
    raise exception 'business % not found', p_business_id using errcode = 'no_data_found';
  end if;
  if exists (select 1 from public.business_memberships
              where business_id = p_business_id and role = 'owner' and accepted_at is not null) then
    raise exception 'this business already has an owner' using errcode = 'check_violation';
  end if;

  select project_id into v_project from public.business_invitations
   where business_id = p_business_id order by created_at desc limit 1;
  v_project := coalesce(v_project,
    (select id from public.projects where business_id = p_business_id order by created_at desc limit 1));

  update public.business_invitations
     set status = 'revoked', revoked_at = now(), revoke_reason = btrim(p_reason)
   where business_id = p_business_id and role = 'owner' and status in ('recorded', 'sent');

  return private.issue_owner_invitation(p_business_id, v_project, p_email);
end;
$$;

-- Records what happened when the server asked Supabase Auth to send an invitation.
-- 'existing_account' means the address already has an account: it is connected at the
-- next sign-in instead. Operators and above.
create function private.record_invitation_delivery(p_invitation_id uuid, p_outcome text, p_detail text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.business_invitations%rowtype;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can record invitation delivery' using errcode = 'insufficient_privilege';
  end if;
  if p_outcome is null or p_outcome not in ('sent', 'existing_account', 'failed') then
    raise exception 'unknown delivery outcome %', p_outcome using errcode = 'invalid_parameter_value';
  end if;
  select * into v_inv from public.business_invitations where id = p_invitation_id for update;
  if not found then
    raise exception 'invitation % not found', p_invitation_id using errcode = 'no_data_found';
  end if;
  if v_inv.status not in ('recorded', 'sent') then
    raise exception 'invitation is %', v_inv.status using errcode = 'check_violation';
  end if;

  update public.business_invitations
     set status = case when p_outcome = 'sent' then 'sent'::public.invitation_status else status end,
         send_count = send_count + case when p_outcome = 'sent' then 1 else 0 end,
         last_sent_at = case when p_outcome = 'sent' then now() else last_sent_at end,
         expires_at = case when p_outcome = 'sent' then greatest(expires_at, now() + interval '14 days')
                           else expires_at end,
         last_delivery_outcome = p_outcome,
         last_delivery_detail = left(nullif(btrim(coalesce(p_detail, '')), ''), 200)
   where id = p_invitation_id;

  if p_outcome = 'sent' and v_inv.project_id is not null then
    perform set_config('eds.project_op', 'invite', true);
    insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload)
    values (v_inv.project_id, 'invitation_sent', v_uid, 'staff',
            jsonb_build_object('invitation_id', p_invitation_id, 'send_count', v_inv.send_count + 1));
    perform set_config('eds.project_op', '', true);
  end if;

  perform private.log_audit(
    'invitation.delivery', v_inv.business_id, 'business_invitation', p_invitation_id::text, null,
    jsonb_build_object('outcome', p_outcome, 'detail', left(nullif(btrim(coalesce(p_detail, '')), ''), 200))
  );
end;
$$;

-- Accepts every open, unexpired invitation for the signed-in user's confirmed email
-- address. Returns how many were accepted. The email comes from auth.users, never from
-- a parameter or an unverified claim.
create function private.accept_my_invitations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email extensions.citext;
  v_inv public.business_invitations%rowtype;
  v_count integer := 0;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = 'insufficient_privilege';
  end if;
  select u.email::extensions.citext into v_email
    from auth.users u where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then
    return 0;
  end if;

  for v_inv in
    select * from public.business_invitations
     where email = v_email and status in ('recorded', 'sent') and expires_at > now()
     order by created_at
     for update
  loop
    if exists (select 1 from public.business_memberships m
                where m.business_id = v_inv.business_id and m.role = 'owner' and m.user_id <> v_uid) then
      continue;
    end if;

    insert into public.business_memberships (business_id, user_id, role, invited_by, invited_at, accepted_at)
    values (v_inv.business_id, v_uid, v_inv.role, v_inv.created_by, v_inv.created_at, now())
    on conflict (business_id, user_id) do update
      set role = excluded.role,
          accepted_at = coalesce(public.business_memberships.accepted_at, now());

    update public.business_invitations
       set status = 'accepted', accepted_at = now(), accepted_by = v_uid
     where id = v_inv.id;

    if v_inv.project_id is not null then
      perform set_config('eds.project_op', 'invite', true);
      insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload, client_visible)
      values (v_inv.project_id, 'owner_joined', v_uid, 'client', jsonb_build_object('role', v_inv.role), true);
      perform set_config('eds.project_op', '', true);
    end if;

    perform private.log_audit(
      'invitation.accept', v_inv.business_id, 'business_invitation', v_inv.id::text, null,
      jsonb_build_object('role', v_inv.role)
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Row Level Security and grants ---------------------------------------------------------

alter table public.business_invitations enable row level security;

-- Staff only. Invitees never read invitations: they accept by signing in.
create policy business_invitations_staff_read on public.business_invitations
  for select to authenticated using ((select private.is_staff('support')));

revoke all on table public.business_invitations from anon;
revoke insert, update, delete on table public.business_invitations from authenticated;

grant execute on function private.provision_business(uuid, text, text, text, text, text, text, text, text, text)
  to authenticated, service_role;
grant execute on function private.reissue_owner_invitation(uuid, text, text) to authenticated, service_role;
grant execute on function private.record_invitation_delivery(uuid, text, text) to authenticated, service_role;
grant execute on function private.accept_my_invitations() to authenticated, service_role;

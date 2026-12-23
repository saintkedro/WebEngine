-- Workflow spine (ADR-0009 decisions 4 to 6; Phase 3 step 2).
--
-- Offers (pricing engine), versioned workflow templates (data) and projects are
-- separate. A project runs one pinned template version. Every stage change goes
-- through private.transition_project, which the database enforces and audits.
--
-- Write model: API roles can only read these tables (staff) or the timeline view
-- (clients). Every write goes through a security definer function below, and triggers
-- reject writes that did not come through one, even from the service role.

-- Types ------------------------------------------------------------------------------

-- The shared lifecycle every template refines. The order matters: rules compare it.
create type public.spine_stage as enum (
  'lead', 'qualified', 'quoted', 'accepted', 'funded', 'discovery', 'in_production',
  'internal_review', 'client_approval', 'handover', 'delivered', 'care', 'closed'
);
create type public.workflow_version_status as enum ('draft', 'published', 'retired');
create type public.project_task_status as enum ('open', 'done', 'cancelled');
create type public.approval_decision as enum ('approved', 'changes_requested');

-- Workflow definitions (data, versioned) ------------------------------------------

create table public.workflow_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]*$'),
  name text not null check (length(name) between 2 and 120),
  description text,
  created_at timestamptz not null default now()
);

create table public.workflow_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.workflow_templates (id),
  version integer not null check (version > 0),
  status public.workflow_version_status not null default 'draft',
  definition_hash text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  published_by uuid references auth.users (id) on delete set null,
  unique (template_id, version)
);

create table public.workflow_stages (
  id uuid primary key default gen_random_uuid(),
  template_version_id uuid not null
    references public.workflow_template_versions (id) on delete cascade,
  key text not null check (key ~ '^[a-z][a-z0-9_]*$'),
  name text not null check (length(name) between 2 and 120),
  -- What the client sees. Internal stage names are never shown to clients.
  client_label text not null check (length(client_label) between 2 and 120),
  spine public.spine_stage not null,
  position integer not null check (position >= 0),
  step_mode text not null default 'human' check (step_mode in ('human', 'automated')),
  -- Staff capability needed to move a project out of this stage.
  required_role public.staff_role not null default 'operator'
    check (required_role >= 'operator'),
  sla_hours integer check (sla_hours is null or sla_hours > 0),
  is_initial boolean not null default false,
  is_terminal boolean not null default false,
  unique (template_version_id, key),
  unique (id, template_version_id)
);

create unique index workflow_stages_one_initial_idx
  on public.workflow_stages (template_version_id) where is_initial;

create table public.workflow_transitions (
  id uuid primary key default gen_random_uuid(),
  template_version_id uuid not null,
  from_stage_id uuid not null,
  to_stage_id uuid not null,
  -- Automated transitions may also be performed by the system (service role).
  automated boolean not null default false,
  requires_reason boolean not null default false,
  -- stage_tasks_done: no open blocking task in the stage being left.
  -- approved: the latest approval recorded in the stage being left is "approved".
  guards text[] not null default '{}'
    check (guards <@ array['stage_tasks_done', 'approved']::text[]),
  unique (from_stage_id, to_stage_id),
  check (from_stage_id <> to_stage_id),
  foreign key (from_stage_id, template_version_id)
    references public.workflow_stages (id, template_version_id) on delete cascade,
  foreign key (to_stage_id, template_version_id)
    references public.workflow_stages (id, template_version_id) on delete cascade
);

-- Tasks created for a project each time it enters the stage.
create table public.workflow_stage_tasks (
  id uuid primary key default gen_random_uuid(),
  template_version_id uuid not null,
  stage_id uuid not null,
  key text not null check (key ~ '^[a-z][a-z0-9_]*$'),
  title text not null check (length(title) between 2 and 200),
  required_role public.staff_role not null default 'operator'
    check (required_role >= 'operator'),
  blocks_exit boolean not null default true,
  sort integer not null default 0,
  unique (stage_id, key),
  foreign key (stage_id, template_version_id)
    references public.workflow_stages (id, template_version_id) on delete cascade
);

-- Projects --------------------------------------------------------------------------

create sequence public.project_number_seq;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique
    default ('PRJ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.project_number_seq')::text, 6, '0')),
  template_version_id uuid not null references public.workflow_template_versions (id),
  title text not null check (length(title) between 2 and 160),
  -- Null until a (prospect) business record exists. Required from provisioning onward.
  business_id uuid references public.businesses (id),
  prospect_name text check (prospect_name is null or length(prospect_name) between 2 and 160),
  prospect_email extensions.citext,
  prospect_phone text,
  current_stage_id uuid not null,
  -- The one accountable staff member (decision 5.2). Tasks can go to anyone.
  owner_user_id uuid not null references public.staff_profiles (user_id),
  on_hold boolean not null default false,
  hold_reason text,
  funded_at timestamptz,
  funding_mode text check (funding_mode in ('verified_payment', 'prototype_manual')),
  funding_order_id uuid references public.orders (id),
  funding_note text,
  closed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (current_stage_id, template_version_id)
    references public.workflow_stages (id, template_version_id),
  check (business_id is not null or prospect_name is not null),
  check ((funded_at is null) = (funding_mode is null)),
  check (funding_mode is distinct from 'verified_payment' or funding_order_id is not null),
  check (funding_mode is distinct from 'prototype_manual' or length(coalesce(funding_note, '')) >= 10),
  check (not on_hold or length(coalesce(hold_reason, '')) >= 3)
);

create index projects_stage_idx on public.projects (current_stage_id) where closed_at is null;
create index projects_owner_idx on public.projects (owner_user_id) where closed_at is null;
create index projects_business_idx on public.projects (business_id);

-- Append-only history of everything that happens to a project (the timeline source).
create table public.project_events (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id),
  kind text not null check (kind in (
    'created', 'transition', 'owner_changed', 'business_linked', 'funded', 'hold', 'resume',
    'task_added', 'task_assigned', 'task_completed', 'task_cancelled', 'approval'
  )),
  from_stage_id uuid references public.workflow_stages (id),
  to_stage_id uuid references public.workflow_stages (id),
  actor_user_id uuid references auth.users (id) on delete set null,
  actor_type text not null check (actor_type in ('staff', 'client', 'system')),
  reason text,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  client_visible boolean not null default false,
  created_at timestamptz not null default now()
);

create index project_events_project_idx on public.project_events (project_id, id);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  stage_id uuid references public.workflow_stages (id),
  template_task_key text,
  title text not null check (length(title) between 2 and 200),
  required_role public.staff_role not null default 'operator'
    check (required_role >= 'operator'),
  assignee_user_id uuid references public.staff_profiles (user_id),
  status public.project_task_status not null default 'open',
  blocks_exit boolean not null default false,
  due_at timestamptz,
  completed_at timestamptz,
  completed_by uuid references auth.users (id) on delete set null,
  closing_note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'open') = (completed_at is null))
);

create index project_tasks_project_idx on public.project_tasks (project_id, status);
create index project_tasks_assignee_idx on public.project_tasks (assignee_user_id) where status = 'open';
create unique index project_tasks_generated_open_idx
  on public.project_tasks (project_id, stage_id, template_task_key)
  where status = 'open' and template_task_key is not null;

-- Approvals record who, when and exactly which version (decision 6).
create table public.project_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  stage_id uuid not null references public.workflow_stages (id),
  subject text not null check (length(subject) between 2 and 80),
  -- The preview checksum or the design link that was shown to the approver.
  version_ref text not null check (length(version_ref) between 3 and 500),
  decision public.approval_decision not null,
  comment text,
  decided_by uuid references auth.users (id) on delete set null,
  recorded_by_staff uuid references auth.users (id) on delete set null,
  staff_reason text,
  evidence_ref text,
  created_at timestamptz not null default now(),
  check ((decided_by is null) <> (recorded_by_staff is null)),
  check (recorded_by_staff is null
         or (length(coalesce(staff_reason, '')) >= 10 and length(coalesce(evidence_ref, '')) >= 3)),
  check (decision <> 'changes_requested' or length(btrim(coalesce(comment, ''))) >= 3)
);

create index project_approvals_project_idx on public.project_approvals (project_id, created_at desc);

-- Guards -------------------------------------------------------------------------------
-- Functions below set eds.project_op (transaction-local) while they write. The
-- triggers reject a write that did not come from the matching function.

create function private.guard_workflow_definition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_version uuid;
  v_status public.workflow_version_status;
begin
  v_version := case when tg_op = 'DELETE' then old.template_version_id else new.template_version_id end;
  select status into v_status from public.workflow_template_versions where id = v_version;
  if coalesce(v_status, 'draft') <> 'draft' then
    raise exception 'workflow template version % is %: its definition is immutable, create a new version',
      v_version, v_status using errcode = 'insufficient_privilege';
  end if;
  if tg_op = 'UPDATE' and new.template_version_id <> old.template_version_id then
    raise exception 'a stage, transition or task cannot move to another version'
      using errcode = 'insufficient_privilege';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger workflow_stages_guard before insert or update or delete on public.workflow_stages
  for each row execute function private.guard_workflow_definition();
create trigger workflow_transitions_guard before insert or update or delete on public.workflow_transitions
  for each row execute function private.guard_workflow_definition();
create trigger workflow_stage_tasks_guard before insert or update or delete on public.workflow_stage_tasks
  for each row execute function private.guard_workflow_definition();

create function private.guard_workflow_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'workflow template versions are created as drafts'
        using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'only draft workflow template versions can be deleted'
        using errcode = 'insufficient_privilege';
    end if;
    return old;
  end if;
  if old.status <> 'draft'
     and (new.template_id, new.version, new.definition_hash)
         is distinct from (old.template_id, old.version, old.definition_hash) then
    raise exception 'workflow template version % is immutable once published', old.id
      using errcode = 'insufficient_privilege';
  end if;
  if new.status is distinct from old.status then
    if old.status = 'draft' and new.status = 'published' then
      if coalesce(current_setting('eds.workflow_op', true), '') <> 'publish' then
        raise exception 'versions are published through publish_workflow_version'
          using errcode = 'insufficient_privilege';
      end if;
    elsif not (old.status = 'published' and new.status = 'retired') then
      raise exception 'illegal workflow version status transition % to %', old.status, new.status
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  return new;
end;
$$;

create trigger workflow_template_versions_guard
  before insert or update or delete on public.workflow_template_versions
  for each row execute function private.guard_workflow_version();

create function private.guard_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_op text := coalesce(current_setting('eds.project_op', true), '');
begin
  if tg_op = 'DELETE' then
    raise exception 'projects cannot be deleted' using errcode = 'insufficient_privilege';
  end if;
  if tg_op = 'INSERT' then
    if v_op <> 'create' then
      raise exception 'projects are created through create_project'
        using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  if (new.template_version_id, new.reference) is distinct from (old.template_version_id, old.reference) then
    raise exception 'a project keeps its workflow template version and reference'
      using errcode = 'insufficient_privilege';
  end if;
  if (new.current_stage_id, new.closed_at) is distinct from (old.current_stage_id, old.closed_at)
     and v_op <> 'transition' then
    raise exception 'a project changes stage only through transition_project'
      using errcode = 'insufficient_privilege';
  end if;
  if (new.funded_at, new.funding_mode, new.funding_order_id, new.funding_note)
     is distinct from (old.funded_at, old.funding_mode, old.funding_order_id, old.funding_note) then
    if v_op <> 'fund' or old.funded_at is not null then
      raise exception 'funding is recorded once, through the funding functions'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  if new.business_id is distinct from old.business_id
     and (v_op <> 'link_business' or old.business_id is not null) then
    raise exception 'a business is linked once, through link_project_business'
      using errcode = 'insufficient_privilege';
  end if;
  if new.owner_user_id is distinct from old.owner_user_id and v_op <> 'owner' then
    raise exception 'the owner changes only through set_project_owner'
      using errcode = 'insufficient_privilege';
  end if;
  if (new.on_hold, new.hold_reason) is distinct from (old.on_hold, old.hold_reason) and v_op <> 'hold' then
    raise exception 'hold changes only through hold_project' using errcode = 'insufficient_privilege';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger projects_guard before insert or update or delete on public.projects
  for each row execute function private.guard_project();

create function private.require_project_op()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(current_setting('eds.project_op', true), '') = '' then
    raise exception 'project records are written through the workflow functions'
      using errcode = 'insufficient_privilege';
  end if;
  if tg_op in ('INSERT', 'UPDATE') and tg_table_name = 'project_tasks' then
    new.updated_at := now();
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger project_events_require_op before insert on public.project_events
  for each row execute function private.require_project_op();
create trigger project_events_append_only before update or delete on public.project_events
  for each row execute function private.reject_mutation();
create trigger project_approvals_require_op before insert on public.project_approvals
  for each row execute function private.require_project_op();
create trigger project_approvals_append_only before update or delete on public.project_approvals
  for each row execute function private.reject_mutation();
create trigger project_tasks_require_op before insert or update on public.project_tasks
  for each row execute function private.require_project_op();
create trigger project_tasks_no_delete before delete on public.project_tasks
  for each row execute function private.reject_mutation();

-- Internal helpers (no API grants) ------------------------------------------------------

create function private.active_staff_role(p_user uuid)
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select s.role from public.staff_profiles s where s.user_id = p_user and s.active;
$$;

create function private.spawn_stage_tasks(p_project_id uuid, p_stage_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.project_tasks
    (project_id, stage_id, template_task_key, title, required_role, blocks_exit, due_at)
  select p_project_id, st.stage_id, st.key, st.title, st.required_role, st.blocks_exit,
         case when s.sla_hours is null then null else now() + make_interval(hours => s.sla_hours) end
    from public.workflow_stage_tasks st
    join public.workflow_stages s on s.id = st.stage_id
   where st.stage_id = p_stage_id
   order by st.sort
  on conflict (project_id, stage_id, template_task_key)
    where status = 'open' and template_task_key is not null do nothing;
$$;

-- Publishing a template version ---------------------------------------------------------

create function private.publish_workflow_version(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_version public.workflow_template_versions%rowtype;
begin
  if v_uid is not null and not private.is_staff('admin') then
    raise exception 'publishing a workflow template version requires an admin'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_version from public.workflow_template_versions where id = p_version_id for update;
  if not found then
    raise exception 'workflow template version % not found', p_version_id using errcode = 'no_data_found';
  end if;
  if v_version.status <> 'draft' then
    raise exception 'workflow template version % is already %', p_version_id, v_version.status;
  end if;

  if (select count(*) from public.workflow_stages
       where template_version_id = p_version_id and is_initial) <> 1 then
    raise exception 'a workflow template version needs exactly one initial stage';
  end if;
  if not exists (select 1 from public.workflow_stages
                  where template_version_id = p_version_id and is_terminal) then
    raise exception 'a workflow template version needs at least one terminal stage';
  end if;
  if exists (
    select 1 from public.workflow_stages s
     where s.template_version_id = p_version_id and s.is_terminal
       and exists (select 1 from public.workflow_transitions t where t.from_stage_id = s.id)
  ) then
    raise exception 'terminal stages cannot have outgoing transitions';
  end if;
  if exists (
    select 1 from public.workflow_stages s
     where s.template_version_id = p_version_id and not s.is_terminal
       and not exists (select 1 from public.workflow_transitions t where t.from_stage_id = s.id)
  ) then
    raise exception 'every non-terminal stage needs an outgoing transition';
  end if;
  if exists (
    with recursive reach(id) as (
      select s.id from public.workflow_stages s
       where s.template_version_id = p_version_id and s.is_initial
      union
      select t.to_stage_id from public.workflow_transitions t join reach r on t.from_stage_id = r.id
    )
    select 1 from public.workflow_stages s
     where s.template_version_id = p_version_id and s.id not in (select id from reach)
  ) then
    raise exception 'every stage must be reachable from the initial stage';
  end if;

  perform set_config('eds.workflow_op', 'publish', true);
  update public.workflow_template_versions
     set status = 'published', published_at = now(), published_by = v_uid
   where id = p_version_id;
  perform set_config('eds.workflow_op', '', true);

  perform private.log_audit(
    'workflow.publish', null, 'workflow_template_version', p_version_id::text, null,
    jsonb_build_object('template_id', v_version.template_id, 'version', v_version.version)
  );
end;
$$;

-- Creating a project ----------------------------------------------------------------------

create function private.create_project(
  p_template_key text,
  p_title text,
  p_owner uuid,
  p_business_id uuid default null,
  p_prospect_name text default null,
  p_prospect_email text default null,
  p_prospect_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_version public.workflow_template_versions%rowtype;
  v_stage public.workflow_stages%rowtype;
  v_owner_role public.staff_role;
  v_id uuid;
begin
  if v_uid is not null and not private.is_staff('operator') then
    raise exception 'only EDS staff can create projects' using errcode = 'insufficient_privilege';
  end if;
  v_owner_role := private.active_staff_role(p_owner);
  if v_owner_role is null or v_owner_role < 'operator' then
    raise exception 'the accountable owner must be active EDS staff with at least the operator role';
  end if;

  select v.* into v_version
    from public.workflow_template_versions v
    join public.workflow_templates t on t.id = v.template_id
   where t.key = p_template_key and v.status = 'published'
   order by v.version desc limit 1;
  if not found then
    raise exception 'no published version of workflow template %', p_template_key;
  end if;
  select * into v_stage from public.workflow_stages
   where template_version_id = v_version.id and is_initial;

  perform set_config('eds.project_op', 'create', true);
  insert into public.projects
    (template_version_id, title, business_id, prospect_name, prospect_email, prospect_phone,
     current_stage_id, owner_user_id, created_by)
  values
    (v_version.id, p_title, p_business_id, p_prospect_name, p_prospect_email::extensions.citext,
     p_prospect_phone, v_stage.id, p_owner, v_uid)
  returning id into v_id;
  perform private.spawn_stage_tasks(v_id, v_stage.id);
  insert into public.project_events
    (project_id, kind, to_stage_id, actor_user_id, actor_type, payload, client_visible)
  values
    (v_id, 'created', v_stage.id, v_uid, case when v_uid is null then 'system' else 'staff' end,
     jsonb_build_object('template', p_template_key, 'template_version', v_version.version), false);
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.create', p_business_id, 'project', v_id::text, null,
    jsonb_build_object('template', p_template_key, 'template_version', v_version.version,
                       'owner', p_owner, 'title', p_title)
  );
  return v_id;
end;
$$;

-- Moving a project between stages -------------------------------------------------------

create function private.transition_project(
  p_project_id uuid,
  p_to_stage_key text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_actor_type text;
  v_project public.projects%rowtype;
  v_from public.workflow_stages%rowtype;
  v_to public.workflow_stages%rowtype;
  v_tr public.workflow_transitions%rowtype;
  v_guard text;
begin
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;

  if v_uid is null then
    v_actor_type := 'system';
  elsif private.is_staff('operator') then
    v_actor_type := 'staff';
  else
    raise exception 'only EDS staff can move a project between stages'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_from from public.workflow_stages where id = v_project.current_stage_id;
  select * into v_to from public.workflow_stages
   where template_version_id = v_project.template_version_id and key = p_to_stage_key;
  if not found then
    raise exception 'stage % does not exist in this project''s workflow', p_to_stage_key;
  end if;
  select * into v_tr from public.workflow_transitions
   where from_stage_id = v_from.id and to_stage_id = v_to.id;
  if not found then
    raise exception 'illegal workflow transition from % to %', v_from.key, v_to.key
      using errcode = 'check_violation';
  end if;

  if v_project.on_hold then
    raise exception 'project is on hold: %', v_project.hold_reason using errcode = 'check_violation';
  end if;
  if v_actor_type = 'staff' and not private.is_staff(v_from.required_role) then
    raise exception 'leaving stage % requires the % role', v_from.key, v_from.required_role
      using errcode = 'insufficient_privilege';
  end if;
  if v_actor_type = 'system' and not v_tr.automated then
    raise exception 'the transition from % to % is not automated', v_from.key, v_to.key
      using errcode = 'insufficient_privilege';
  end if;
  if v_tr.requires_reason and length(btrim(coalesce(p_reason, ''))) < 5 then
    raise exception 'the transition from % to % requires a reason', v_from.key, v_to.key;
  end if;

  -- Rules that hold for every template (ADR-0009: Funded gate, provisioned business).
  if v_to.spine > 'accepted' and v_to.spine <> 'closed' and v_project.funded_at is null then
    raise exception 'project is not funded: no work starts before a verified payment or deposit'
      using errcode = 'check_violation';
  end if;
  if v_to.spine >= 'discovery' and v_to.spine <> 'closed' and v_project.business_id is null then
    raise exception 'a business must be linked to the project before stage %', v_to.key
      using errcode = 'check_violation';
  end if;

  foreach v_guard in array v_tr.guards loop
    if v_guard = 'stage_tasks_done' then
      if exists (select 1 from public.project_tasks
                  where project_id = p_project_id and stage_id = v_from.id
                    and blocks_exit and status = 'open') then
        raise exception 'stage % has open blocking tasks', v_from.key using errcode = 'check_violation';
      end if;
    elsif v_guard = 'approved' then
      if coalesce((select a.decision::text from public.project_approvals a
                    where a.project_id = p_project_id and a.stage_id = v_from.id
                      -- Only an approval given during this visit to the stage counts.
                      and a.created_at >= coalesce(
                        (select max(e.created_at) from public.project_events e
                          where e.project_id = p_project_id and e.kind = 'transition'
                            and e.to_stage_id = v_from.id),
                        '-infinity'::timestamptz)
                    order by a.created_at desc, a.id desc limit 1), '') <> 'approved' then
        raise exception 'stage % needs an approval before the project can move on', v_from.key
          using errcode = 'check_violation';
      end if;
    end if;
  end loop;

  perform set_config('eds.project_op', 'transition', true);
  update public.projects
     set current_stage_id = v_to.id,
         closed_at = case when v_to.is_terminal then now() else null end
   where id = p_project_id;
  perform private.spawn_stage_tasks(p_project_id, v_to.id);
  insert into public.project_events
    (project_id, kind, from_stage_id, to_stage_id, actor_user_id, actor_type, reason, payload, client_visible)
  values
    (p_project_id, 'transition', v_from.id, v_to.id, v_uid, v_actor_type, nullif(btrim(p_reason), ''),
     jsonb_build_object('from', v_from.key, 'to', v_to.key, 'from_spine', v_from.spine, 'to_spine', v_to.spine),
     true);
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.transition', v_project.business_id, 'project', p_project_id::text,
    jsonb_build_object('stage', v_from.key),
    jsonb_build_object('stage', v_to.key, 'reason', nullif(btrim(p_reason), ''), 'actor_type', v_actor_type)
  );
end;
$$;

-- Ownership, business link, hold ----------------------------------------------------------

create function private.set_project_owner(p_project_id uuid, p_new_owner uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
  v_role public.staff_role;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can change a project owner' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_uid <> v_project.owner_user_id and not private.is_staff('admin') then
    raise exception 'only the current owner or an admin can hand a project over'
      using errcode = 'insufficient_privilege';
  end if;
  v_role := private.active_staff_role(p_new_owner);
  if v_role is null or v_role < 'operator' then
    raise exception 'the accountable owner must be active EDS staff with at least the operator role';
  end if;

  perform set_config('eds.project_op', 'owner', true);
  update public.projects set owner_user_id = p_new_owner where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, reason, payload)
  values (p_project_id, 'owner_changed', v_uid, 'staff', nullif(btrim(p_reason), ''),
          jsonb_build_object('from', v_project.owner_user_id, 'to', p_new_owner));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.owner_change', v_project.business_id, 'project', p_project_id::text,
    jsonb_build_object('owner', v_project.owner_user_id),
    jsonb_build_object('owner', p_new_owner, 'reason', nullif(btrim(p_reason), ''))
  );
end;
$$;

create function private.link_project_business(p_project_id uuid, p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
begin
  if v_uid is not null and not private.is_staff('admin') then
    raise exception 'linking a business requires an admin' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_project.business_id is not null then
    raise exception 'project % is already linked to a business', p_project_id;
  end if;

  perform set_config('eds.project_op', 'link_business', true);
  update public.projects set business_id = p_business_id where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload)
  values (p_project_id, 'business_linked', v_uid, case when v_uid is null then 'system' else 'staff' end,
          jsonb_build_object('business_id', p_business_id));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.link_business', p_business_id, 'project', p_project_id::text, null,
    jsonb_build_object('business_id', p_business_id)
  );
end;
$$;

create function private.hold_project(p_project_id uuid, p_on_hold boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can hold or resume a project' using errcode = 'insufficient_privilege';
  end if;
  if p_on_hold and length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'holding a project requires a reason';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_project.on_hold = p_on_hold then
    return;
  end if;

  perform set_config('eds.project_op', 'hold', true);
  update public.projects
     set on_hold = p_on_hold, hold_reason = case when p_on_hold then btrim(p_reason) else null end
   where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, reason)
  values (p_project_id, case when p_on_hold then 'hold' else 'resume' end, v_uid, 'staff',
          nullif(btrim(p_reason), ''));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    case when p_on_hold then 'project.hold' else 'project.resume' end,
    v_project.business_id, 'project', p_project_id::text, null,
    jsonb_build_object('reason', nullif(btrim(p_reason), ''))
  );
end;
$$;

-- Funding (the Funded gate) --------------------------------------------------------------

-- Prototype mode until payments exist (Phase 6): a staff action, never presented as a
-- real payment. It records its mode, reason and actor, and is audited.
create function private.fund_project_prototype(p_project_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
begin
  if v_uid is null or not private.is_staff('admin') then
    raise exception 'marking a project funded in prototype mode requires an admin'
      using errcode = 'insufficient_privilege';
  end if;
  if length(btrim(coalesce(p_note, ''))) < 10 then
    raise exception 'prototype funding requires a reason of at least 10 characters';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_project.funded_at is not null then
    raise exception 'project % is already funded', p_project_id;
  end if;

  perform set_config('eds.project_op', 'fund', true);
  update public.projects
     set funded_at = now(), funding_mode = 'prototype_manual', funding_note = btrim(p_note)
   where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, reason, payload)
  values (p_project_id, 'funded', v_uid, 'staff', btrim(p_note),
          jsonb_build_object('mode', 'prototype_manual', 'label', 'Prototype: not a verified payment'));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.fund_prototype', v_project.business_id, 'project', p_project_id::text, null,
    jsonb_build_object('mode', 'prototype_manual', 'note', btrim(p_note))
  );
end;
$$;

-- Called by the server once an order's payment is verified (service role only).
create function private.fund_project_verified(p_project_id uuid, p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects%rowtype;
  v_order public.orders%rowtype;
begin
  if (select auth.uid()) is not null then
    raise exception 'verified funding is recorded by the server only' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if v_project.funded_at is not null then
    raise exception 'project % is already funded', p_project_id;
  end if;
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    raise exception 'order % not found', p_order_id using errcode = 'no_data_found';
  end if;
  if v_project.business_id is null or v_order.business_id <> v_project.business_id then
    raise exception 'the order must belong to the business linked to the project';
  end if;
  if v_order.status not in ('paid', 'provisioning', 'fulfilled') or v_order.paid_at is null then
    raise exception 'order % has no verified payment', p_order_id using errcode = 'check_violation';
  end if;

  perform set_config('eds.project_op', 'fund', true);
  update public.projects
     set funded_at = now(), funding_mode = 'verified_payment', funding_order_id = p_order_id
   where id = p_project_id;
  insert into public.project_events (project_id, kind, actor_type, payload, client_visible)
  values (p_project_id, 'funded', 'system',
          jsonb_build_object('mode', 'verified_payment', 'order_id', p_order_id), true);
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.fund_verified', v_project.business_id, 'project', p_project_id::text, null,
    jsonb_build_object('mode', 'verified_payment', 'order_id', p_order_id)
  );
end;
$$;

-- Tasks and assignment ----------------------------------------------------------------------

create function private.add_task(
  p_project_id uuid,
  p_title text,
  p_required_role public.staff_role default 'operator',
  p_assignee uuid default null,
  p_due_at timestamptz default null,
  p_blocks_exit boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
  v_id uuid;
  v_role public.staff_role;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can add tasks' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  if p_assignee is not null then
    v_role := private.active_staff_role(p_assignee);
    if v_role is null or v_role < p_required_role then
      raise exception 'the assignee must be active staff with at least the % role', p_required_role;
    end if;
    if p_assignee <> v_uid and v_uid <> v_project.owner_user_id and not private.is_staff('admin') then
      raise exception 'only the project owner or an admin can assign work to someone else'
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  perform set_config('eds.project_op', 'task', true);
  insert into public.project_tasks
    (project_id, stage_id, title, required_role, assignee_user_id, blocks_exit, due_at, created_by)
  values
    (p_project_id, v_project.current_stage_id, p_title, p_required_role, p_assignee, p_blocks_exit,
     p_due_at, v_uid)
  returning id into v_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload)
  values (p_project_id, 'task_added', v_uid, 'staff',
          jsonb_build_object('task_id', v_id, 'title', p_title, 'assignee', p_assignee));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.task_add', v_project.business_id, 'project_task', v_id::text, null,
    jsonb_build_object('project_id', p_project_id, 'title', p_title, 'assignee', p_assignee)
  );
  return v_id;
end;
$$;

create function private.assign_task(p_task_id uuid, p_assignee uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.project_tasks%rowtype;
  v_project public.projects%rowtype;
  v_role public.staff_role;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can assign tasks' using errcode = 'insufficient_privilege';
  end if;
  select * into v_task from public.project_tasks where id = p_task_id for update;
  if not found then
    raise exception 'task % not found', p_task_id using errcode = 'no_data_found';
  end if;
  if v_task.status <> 'open' then
    raise exception 'task % is %', p_task_id, v_task.status;
  end if;
  select * into v_project from public.projects where id = v_task.project_id;

  if p_assignee is not null then
    v_role := private.active_staff_role(p_assignee);
    if v_role is null or v_role < v_task.required_role then
      raise exception 'the assignee must be active staff with at least the % role', v_task.required_role;
    end if;
  end if;
  -- Anyone on the team can take work themselves; handing it to someone else needs the owner or an admin.
  if p_assignee is distinct from v_uid
     and v_uid <> v_project.owner_user_id and not private.is_staff('admin') then
    raise exception 'only the project owner or an admin can assign work to someone else'
      using errcode = 'insufficient_privilege';
  end if;

  perform set_config('eds.project_op', 'task', true);
  update public.project_tasks set assignee_user_id = p_assignee where id = p_task_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, payload)
  values (v_task.project_id, 'task_assigned', v_uid, 'staff',
          jsonb_build_object('task_id', p_task_id, 'title', v_task.title,
                             'from', v_task.assignee_user_id, 'to', p_assignee));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.task_assign', v_project.business_id, 'project_task', p_task_id::text,
    jsonb_build_object('assignee', v_task.assignee_user_id),
    jsonb_build_object('assignee', p_assignee)
  );
end;
$$;

create function private.close_task(p_task_id uuid, p_status public.project_task_status, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_task public.project_tasks%rowtype;
  v_project public.projects%rowtype;
begin
  if v_uid is null or not private.is_staff('operator') then
    raise exception 'only EDS staff can close tasks' using errcode = 'insufficient_privilege';
  end if;
  if p_status not in ('done', 'cancelled') then
    raise exception 'a task is closed as done or cancelled';
  end if;
  select * into v_task from public.project_tasks where id = p_task_id for update;
  if not found then
    raise exception 'task % not found', p_task_id using errcode = 'no_data_found';
  end if;
  if v_task.status <> 'open' then
    raise exception 'task % is already %', p_task_id, v_task.status;
  end if;
  select * into v_project from public.projects where id = v_task.project_id;
  if v_uid is distinct from v_task.assignee_user_id
     and v_uid <> v_project.owner_user_id and not private.is_staff('admin') then
    raise exception 'only the assignee, the project owner or an admin can close this task'
      using errcode = 'insufficient_privilege';
  end if;
  if p_status = 'cancelled' and length(btrim(coalesce(p_note, ''))) < 3 then
    raise exception 'cancelling a task requires a reason';
  end if;

  perform set_config('eds.project_op', 'task', true);
  update public.project_tasks
     set status = p_status, completed_at = now(), completed_by = v_uid, closing_note = nullif(btrim(p_note), '')
   where id = p_task_id;
  insert into public.project_events (project_id, kind, actor_user_id, actor_type, reason, payload)
  values (v_task.project_id, case when p_status = 'done' then 'task_completed' else 'task_cancelled' end,
          v_uid, 'staff', nullif(btrim(p_note), ''),
          jsonb_build_object('task_id', p_task_id, 'title', v_task.title));
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    case when p_status = 'done' then 'project.task_complete' else 'project.task_cancel' end,
    v_project.business_id, 'project_task', p_task_id::text, null,
    jsonb_build_object('status', p_status, 'note', nullif(btrim(p_note), ''))
  );
end;
$$;

-- Approvals --------------------------------------------------------------------------------

create function private.record_project_approval(
  p_project_id uuid,
  p_subject text,
  p_version_ref text,
  p_decision public.approval_decision,
  p_comment text default null,
  p_staff_reason text default null,
  p_evidence_ref text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_project public.projects%rowtype;
  v_stage public.workflow_stages%rowtype;
  v_by_staff boolean;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'an approval is recorded by a signed-in user' using errcode = 'insufficient_privilege';
  end if;
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project % not found', p_project_id using errcode = 'no_data_found';
  end if;
  select * into v_stage from public.workflow_stages where id = v_project.current_stage_id;
  if v_stage.spine <> 'client_approval' then
    raise exception 'approvals are recorded only while the project awaits client approval'
      using errcode = 'check_violation';
  end if;

  v_by_staff := private.is_staff('operator');
  if not v_by_staff then
    -- Clients: owner only for now (D-57).
    if v_project.business_id is null
       or not exists (select 1 from private.my_business_ids('owner') b where b = v_project.business_id) then
      raise exception 'only the business owner can approve' using errcode = 'insufficient_privilege';
    end if;
  end if;

  perform set_config('eds.project_op', 'approval', true);
  insert into public.project_approvals
    (project_id, stage_id, subject, version_ref, decision, comment, decided_by, recorded_by_staff,
     staff_reason, evidence_ref)
  values
    (p_project_id, v_stage.id, p_subject, p_version_ref, p_decision, p_comment,
     case when v_by_staff then null else v_uid end,
     case when v_by_staff then v_uid else null end,
     case when v_by_staff then p_staff_reason else null end,
     case when v_by_staff then p_evidence_ref else null end)
  returning id into v_id;
  insert into public.project_events
    (project_id, kind, to_stage_id, actor_user_id, actor_type, reason, payload, client_visible)
  values
    (p_project_id, 'approval', v_stage.id, v_uid, case when v_by_staff then 'staff' else 'client' end,
     nullif(btrim(p_comment), ''),
     jsonb_build_object('approval_id', v_id, 'subject', p_subject, 'decision', p_decision,
                        'recorded_by_staff', v_by_staff),
     true);
  perform set_config('eds.project_op', '', true);

  perform private.log_audit(
    'project.approval', v_project.business_id, 'project', p_project_id::text, null,
    jsonb_build_object('approval_id', v_id, 'subject', p_subject, 'decision', p_decision,
                       'version_ref', p_version_ref, 'recorded_by_staff', v_by_staff)
  );
  return v_id;
end;
$$;

-- Timeline view ---------------------------------------------------------------------------
-- Staff see everything. Clients see only events marked client-visible for their own
-- businesses, with the template's client labels instead of internal stage names.

create view public.project_timeline
with (security_barrier = true)
as
select
  e.id as event_id,
  e.project_id,
  p.reference as project_reference,
  p.business_id,
  e.kind,
  e.created_at,
  e.actor_type,
  fs.client_label as from_label,
  ts.client_label as to_label,
  case when private.is_staff('support') then fs.key end as from_stage_key,
  case when private.is_staff('support') then ts.key end as to_stage_key,
  case when private.is_staff('support') then e.reason end as reason,
  case when private.is_staff('support') then e.actor_user_id end as actor_user_id,
  case when private.is_staff('support') then e.payload end as payload,
  e.client_visible
from public.project_events e
join public.projects p on p.id = e.project_id
left join public.workflow_stages fs on fs.id = e.from_stage_id
left join public.workflow_stages ts on ts.id = e.to_stage_id
where (select private.is_staff('support'))
   or (e.client_visible and p.business_id in (select private.my_business_ids('viewer')));

-- Row Level Security and grants -------------------------------------------------------------

alter table public.workflow_templates enable row level security;
alter table public.workflow_template_versions enable row level security;
alter table public.workflow_stages enable row level security;
alter table public.workflow_transitions enable row level security;
alter table public.workflow_stage_tasks enable row level security;
alter table public.projects enable row level security;
alter table public.project_events enable row level security;
alter table public.project_tasks enable row level security;
alter table public.project_approvals enable row level security;

-- Definitions: staff read; admins write (published versions are immutable by trigger).
do $$
declare
  t text;
begin
  foreach t in array array[
    'workflow_templates', 'workflow_template_versions', 'workflow_stages',
    'workflow_transitions', 'workflow_stage_tasks'
  ] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select private.is_staff(''support'')))',
      t || '_staff_read', t);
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

  -- Project records: staff read only. Clients read the timeline view; writes use functions.
  foreach t in array array['projects', 'project_events', 'project_tasks', 'project_approvals'] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select private.is_staff(''support'')))',
      t || '_staff_read', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke insert, update, delete on table public.%I from authenticated', t);
  end loop;
end;
$$;

revoke all on public.project_timeline from anon, authenticated;
grant select on public.project_timeline to authenticated, service_role;

-- Functions: signed-in users (each checks the caller) and the server.
do $$
declare
  f text;
begin
  foreach f in array array[
    'publish_workflow_version(uuid)',
    'create_project(text, text, uuid, uuid, text, text, text)',
    'transition_project(uuid, text, text)',
    'set_project_owner(uuid, uuid, text)',
    'link_project_business(uuid, uuid)',
    'hold_project(uuid, boolean, text)',
    'fund_project_prototype(uuid, text)',
    'add_task(uuid, text, public.staff_role, uuid, timestamptz, boolean)',
    'assign_task(uuid, uuid)',
    'close_task(uuid, public.project_task_status, text)',
    'record_project_approval(uuid, text, text, public.approval_decision, text, text, text)'
  ] loop
    execute format('grant execute on function private.%s to authenticated, service_role', f);
  end loop;
end;
$$;

-- Verified funding is the server's alone.
grant execute on function private.fund_project_verified(uuid, uuid) to service_role;

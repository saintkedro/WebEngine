import type { Sql } from '@eds/db';
import type { StaffRole } from './definition.ts';

// Project service. Every function takes a transaction opened with withActor, and the
// database decides whether the caller may do it. These are thin wrappers: the rules
// (legal transitions, the Funded gate, who may assign work, approvals) live in the
// workflow functions of migration 0010, not here.

export interface CreateProjectInput {
  templateKey: string;
  title: string;
  /** The accountable staff member: active staff, operator or above. */
  ownerUserId: string;
  businessId?: string | null;
  prospectName?: string | null;
  prospectEmail?: string | null;
  prospectPhone?: string | null;
}

export async function createProject(tx: Sql, input: CreateProjectInput): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    'select private.create_project($1, $2, $3, $4, $5, $6, $7) as id',
    [
      input.templateKey, input.title, input.ownerUserId, input.businessId ?? null,
      input.prospectName ?? null, input.prospectEmail ?? null, input.prospectPhone ?? null,
    ],
  );
  return rows[0]!.id;
}

export async function transitionProject(
  tx: Sql,
  projectId: string,
  toStageKey: string,
  reason?: string,
): Promise<void> {
  await tx.query('select private.transition_project($1, $2, $3)', [projectId, toStageKey, reason ?? null]);
}

export async function setProjectOwner(tx: Sql, projectId: string, newOwnerId: string, reason?: string) {
  await tx.query('select private.set_project_owner($1, $2, $3)', [projectId, newOwnerId, reason ?? null]);
}

export async function linkProjectBusiness(tx: Sql, projectId: string, businessId: string) {
  await tx.query('select private.link_project_business($1, $2)', [projectId, businessId]);
}

export async function holdProject(tx: Sql, projectId: string, onHold: boolean, reason?: string) {
  await tx.query('select private.hold_project($1, $2, $3)', [projectId, onHold, reason ?? null]);
}

/**
 * Prototype funding: a staff action that stands in for a verified payment until Phase 6.
 * It is recorded as `prototype_manual`, never as a payment. Admin only.
 */
export async function fundProjectPrototype(tx: Sql, projectId: string, note: string) {
  await tx.query('select private.fund_project_prototype($1, $2)', [projectId, note]);
}

/** Server only: records funding from an order whose payment has been verified. */
export async function fundProjectVerified(tx: Sql, projectId: string, orderId: string) {
  await tx.query('select private.fund_project_verified($1, $2)', [projectId, orderId]);
}

export interface AddTaskInput {
  projectId: string;
  title: string;
  requiredRole?: StaffRole;
  assigneeUserId?: string | null;
  dueAt?: Date | null;
  blocksExit?: boolean;
}

export async function addTask(tx: Sql, input: AddTaskInput): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    'select private.add_task($1, $2, $3, $4, $5, $6) as id',
    [
      input.projectId, input.title, input.requiredRole ?? 'operator', input.assigneeUserId ?? null,
      input.dueAt ?? null, input.blocksExit ?? false,
    ],
  );
  return rows[0]!.id;
}

export async function assignTask(tx: Sql, taskId: string, assigneeUserId: string | null) {
  await tx.query('select private.assign_task($1, $2)', [taskId, assigneeUserId]);
}

export async function completeTask(tx: Sql, taskId: string, note?: string) {
  await tx.query(`select private.close_task($1, 'done', $2)`, [taskId, note ?? null]);
}

export async function cancelTask(tx: Sql, taskId: string, reason: string) {
  await tx.query(`select private.close_task($1, 'cancelled', $2)`, [taskId, reason]);
}

export interface RecordApprovalInput {
  projectId: string;
  /** What is being approved, for example "website" or "design". */
  subject: string;
  /** The exact version shown: a preview checksum or a design link. */
  versionRef: string;
  decision: 'approved' | 'changes_requested';
  comment?: string;
  /** Staff recording an offline approval must give both of these. */
  staffReason?: string;
  evidenceRef?: string;
}

export async function recordApproval(tx: Sql, input: RecordApprovalInput): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    'select private.record_project_approval($1, $2, $3, $4, $5, $6, $7) as id',
    [
      input.projectId, input.subject, input.versionRef, input.decision, input.comment ?? null,
      input.staffReason ?? null, input.evidenceRef ?? null,
    ],
  );
  return rows[0]!.id;
}

export interface ProjectRow {
  id: string;
  reference: string;
  title: string;
  businessId: string | null;
  stageKey: string;
  stageName: string;
  clientLabel: string;
  spine: string;
  ownerUserId: string;
  onHold: boolean;
  fundedAt: Date | null;
  fundingMode: string | null;
  closedAt: Date | null;
  templateKey: string;
  templateVersion: number;
  prospectName: string | null;
  prospectEmail: string | null;
  prospectPhone: string | null;
}

/** Staff view of a project with its current stage. */
export async function getProject(tx: Sql, projectId: string): Promise<ProjectRow | null> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select p.id, p.reference, p.title, p.business_id, s.key as stage_key, s.name as stage_name,
            s.client_label, s.spine, p.owner_user_id, p.on_hold, p.funded_at, p.funding_mode,
            p.closed_at, t.key as template_key, v.version as template_version,
            p.prospect_name, p.prospect_email::text as prospect_email, p.prospect_phone
       from public.projects p
       join public.workflow_stages s on s.id = p.current_stage_id
       join public.workflow_template_versions v on v.id = p.template_version_id
       join public.workflow_templates t on t.id = v.template_id
      where p.id = $1`,
    [projectId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id as string,
    reference: r.reference as string,
    title: r.title as string,
    businessId: (r.business_id as string | null) ?? null,
    stageKey: r.stage_key as string,
    stageName: r.stage_name as string,
    clientLabel: r.client_label as string,
    spine: r.spine as string,
    ownerUserId: r.owner_user_id as string,
    onHold: r.on_hold as boolean,
    fundedAt: (r.funded_at as Date | null) ?? null,
    fundingMode: (r.funding_mode as string | null) ?? null,
    closedAt: (r.closed_at as Date | null) ?? null,
    templateKey: r.template_key as string,
    templateVersion: Number(r.template_version),
    prospectName: (r.prospect_name as string | null) ?? null,
    prospectEmail: (r.prospect_email as string | null) ?? null,
    prospectPhone: (r.prospect_phone as string | null) ?? null,
  };
}

export interface ProjectListRow {
  id: string;
  reference: string;
  title: string;
  templateKey: string;
  templateName: string;
  stageName: string;
  spine: string;
  businessId: string | null;
  businessName: string | null;
  prospectName: string | null;
  ownerName: string | null;
  onHold: boolean;
  fundedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
}

/** Staff project queue, newest first. Open projects only unless includeClosed is set. */
export async function listProjects(tx: Sql, options: { includeClosed?: boolean; limit?: number } = {}): Promise<ProjectListRow[]> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select p.id, p.reference, p.title, t.key as template_key, t.name as template_name, s.name as stage_name,
            s.spine, p.business_id, b.display_name as business_name, p.prospect_name,
            sp.display_name as owner_name, p.on_hold, p.funded_at, p.closed_at, p.created_at
       from public.projects p
       join public.workflow_stages s on s.id = p.current_stage_id
       join public.workflow_template_versions v on v.id = p.template_version_id
       join public.workflow_templates t on t.id = v.template_id
       left join public.businesses b on b.id = p.business_id
       left join public.staff_profiles sp on sp.user_id = p.owner_user_id
      where $1::boolean or p.closed_at is null
      order by p.created_at desc
      limit $2`,
    [options.includeClosed ?? false, Math.min(Math.max(options.limit ?? 100, 1), 500)],
  );
  return rows.map((r) => ({
    id: r.id as string,
    reference: r.reference as string,
    title: r.title as string,
    templateKey: r.template_key as string,
    templateName: r.template_name as string,
    stageName: r.stage_name as string,
    spine: r.spine as string,
    businessId: (r.business_id as string | null) ?? null,
    businessName: (r.business_name as string | null) ?? null,
    prospectName: (r.prospect_name as string | null) ?? null,
    ownerName: (r.owner_name as string | null) ?? null,
    onHold: r.on_hold as boolean,
    fundedAt: (r.funded_at as Date | null) ?? null,
    closedAt: (r.closed_at as Date | null) ?? null,
    createdAt: r.created_at as Date,
  }));
}

export interface TimelineEntry {
  eventId: number;
  projectId: string;
  kind: string;
  createdAt: Date;
  actorType: string;
  fromLabel: string | null;
  toLabel: string | null;
  /** Staff only: null for clients. */
  reason: string | null;
}

/** Project timeline. Clients get client-visible events with client labels only. */
export async function listTimeline(tx: Sql, projectId: string): Promise<TimelineEntry[]> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select event_id, project_id, kind, created_at, actor_type, from_label, to_label, reason
       from public.project_timeline where project_id = $1 order by event_id`,
    [projectId],
  );
  return rows.map((r) => ({
    eventId: Number(r.event_id),
    projectId: r.project_id as string,
    kind: r.kind as string,
    createdAt: r.created_at as Date,
    actorType: r.actor_type as string,
    fromLabel: (r.from_label as string | null) ?? null,
    toLabel: (r.to_label as string | null) ?? null,
    reason: (r.reason as string | null) ?? null,
  }));
}

export interface TaskRow {
  id: string;
  title: string;
  status: 'open' | 'done' | 'cancelled';
  assigneeUserId: string | null;
  blocksExit: boolean;
  dueAt: Date | null;
}

export async function listTasks(tx: Sql, projectId: string): Promise<TaskRow[]> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select id, title, status, assignee_user_id, blocks_exit, due_at
       from public.project_tasks where project_id = $1 order by created_at, title`,
    [projectId],
  );
  return rows.map((r) => ({
    id: r.id as string,
    title: r.title as string,
    status: r.status as TaskRow['status'],
    assigneeUserId: (r.assignee_user_id as string | null) ?? null,
    blocksExit: r.blocks_exit as boolean,
    dueAt: (r.due_at as Date | null) ?? null,
  }));
}

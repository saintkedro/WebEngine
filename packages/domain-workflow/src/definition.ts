import { createHash } from 'node:crypto';

// Workflow template definitions are data (ADR-0009). This file holds their shape, the
// checks that mirror the database's publish rules (so mistakes fail in a unit test, not
// at deploy time) and the canonical hash used to detect that a definition changed.

export const SPINE_STAGES = [
  'lead', 'qualified', 'quoted', 'accepted', 'funded', 'discovery', 'in_production',
  'internal_review', 'client_approval', 'handover', 'delivered', 'care', 'closed',
] as const;
export type SpineStage = (typeof SPINE_STAGES)[number];

export type StaffRole = 'operator' | 'admin' | 'super_admin';
export type TransitionGuard = 'stage_tasks_done' | 'approved';

export interface TaskDefinition {
  key: string;
  title: string;
  requiredRole?: StaffRole;
  /** Defaults to true: the project cannot leave the stage while the task is open. */
  blocksExit?: boolean;
}

export interface StageDefinition {
  key: string;
  /** Internal name for staff. */
  name: string;
  /** What the client sees. Internal stage names are never shown to clients. */
  clientLabel: string;
  spine: SpineStage;
  mode?: 'human' | 'automated';
  /** Capability needed to move a project out of this stage. Defaults to operator. */
  requiredRole?: StaffRole;
  /** Target duration. Null until the pilot measures real timings. */
  slaHours?: number | null;
  initial?: boolean;
  terminal?: boolean;
  tasks?: TaskDefinition[];
}

export interface TransitionDefinition {
  from: string;
  to: string;
  /** The system (service role) may perform it as well as staff. */
  automated?: boolean;
  requiresReason?: boolean;
  guards?: TransitionGuard[];
}

export interface WorkflowDefinition {
  key: string;
  name: string;
  description: string;
  stages: StageDefinition[];
  transitions: TransitionDefinition[];
}

const KEY = /^[a-z][a-z0-9_]*$/;

/** Returns every problem found; empty means the definition satisfies the publish rules. */
export function validateDefinition(def: WorkflowDefinition): string[] {
  const problems: string[] = [];
  if (!KEY.test(def.key)) problems.push(`template key "${def.key}" is not a valid key`);

  const stages = new Map<string, StageDefinition>();
  for (const stage of def.stages) {
    if (!KEY.test(stage.key)) problems.push(`stage key "${stage.key}" is not a valid key`);
    if (stages.has(stage.key)) problems.push(`duplicate stage "${stage.key}"`);
    stages.set(stage.key, stage);
    if (!SPINE_STAGES.includes(stage.spine)) problems.push(`stage "${stage.key}" has unknown spine "${stage.spine}"`);
    if (stage.clientLabel.trim().length < 2) problems.push(`stage "${stage.key}" needs a client label`);
    const taskKeys = new Set<string>();
    for (const task of stage.tasks ?? []) {
      if (!KEY.test(task.key)) problems.push(`task key "${task.key}" in "${stage.key}" is not a valid key`);
      if (taskKeys.has(task.key)) problems.push(`duplicate task "${task.key}" in "${stage.key}"`);
      taskKeys.add(task.key);
    }
  }

  const initial = def.stages.filter((s) => s.initial);
  if (initial.length !== 1) problems.push(`needs exactly one initial stage, found ${initial.length}`);
  if (!def.stages.some((s) => s.terminal)) problems.push('needs at least one terminal stage');

  const seen = new Set<string>();
  const outgoing = new Map<string, string[]>();
  for (const t of def.transitions) {
    const id = `${t.from}->${t.to}`;
    if (!stages.has(t.from) || !stages.has(t.to)) {
      problems.push(`transition ${id} refers to an unknown stage`);
      continue;
    }
    if (t.from === t.to) problems.push(`transition ${id} loops onto itself`);
    if (seen.has(id)) problems.push(`duplicate transition ${id}`);
    seen.add(id);
    outgoing.set(t.from, [...(outgoing.get(t.from) ?? []), t.to]);
  }

  for (const stage of def.stages) {
    const out = outgoing.get(stage.key) ?? [];
    if (stage.terminal && out.length > 0) problems.push(`terminal stage "${stage.key}" has outgoing transitions`);
    if (!stage.terminal && out.length === 0) problems.push(`non-terminal stage "${stage.key}" has no way out`);
  }

  if (initial.length === 1) {
    const reached = new Set<string>([initial[0]!.key]);
    const queue = [initial[0]!.key];
    while (queue.length > 0) {
      for (const next of outgoing.get(queue.shift()!) ?? []) {
        if (!reached.has(next)) {
          reached.add(next);
          queue.push(next);
        }
      }
    }
    for (const stage of def.stages) {
      if (!reached.has(stage.key)) problems.push(`stage "${stage.key}" is unreachable from the initial stage`);
    }
  }
  return problems;
}

/** Throws with every problem listed. */
export function assertValidDefinition(def: WorkflowDefinition): void {
  const problems = validateDefinition(def);
  if (problems.length > 0) {
    throw new Error(`Invalid workflow definition "${def.key}":\n- ${problems.join('\n- ')}`);
  }
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    );
  }
  return value;
}

/** Stable SHA-256 of a definition; unchanged definitions never create a new version. */
export function definitionHash(def: WorkflowDefinition): string {
  return createHash('sha256').update(JSON.stringify(canonical(def))).digest('hex');
}

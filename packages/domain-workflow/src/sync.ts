import type { Sql } from '@eds/db';
import { assertValidDefinition, definitionHash, type WorkflowDefinition } from './definition.ts';

export interface WorkflowSyncReport {
  templatesCreated: string[];
  versionsPublished: string[];
  unchanged: string[];
}

/**
 * Writes workflow definitions to the database as versioned, immutable template versions.
 * A definition whose content hash matches an existing version is left alone; a changed
 * definition becomes the next version and is published. Projects already running keep the
 * version they started with. Run as an admin or the system actor.
 */
export async function syncWorkflowTemplates(
  tx: Sql,
  definitions: readonly WorkflowDefinition[],
): Promise<WorkflowSyncReport> {
  const report: WorkflowSyncReport = { templatesCreated: [], versionsPublished: [], unchanged: [] };

  for (const def of definitions) {
    assertValidDefinition(def);
    const hash = definitionHash(def);

    const existing = await tx.query<{ id: string }>(
      'select id from public.workflow_templates where key = $1',
      [def.key],
    );
    let templateId = existing.rows[0]?.id;
    if (!templateId) {
      const created = await tx.query<{ id: string }>(
        'insert into public.workflow_templates (key, name, description) values ($1, $2, $3) returning id',
        [def.key, def.name, def.description],
      );
      templateId = created.rows[0]!.id;
      report.templatesCreated.push(def.key);
    }

    // Compare with the latest published version only: reverting to an older definition is a
    // change, and becomes a new version (versions are never reused or edited).
    const latest = await tx.query<{ definition_hash: string | null }>(
      `select definition_hash from public.workflow_template_versions
        where template_id = $1 and status = 'published' order by version desc limit 1`,
      [templateId],
    );
    if (latest.rows[0]?.definition_hash === hash) {
      report.unchanged.push(def.key);
      continue;
    }

    const next = await tx.query<{ version: number }>(
      'select coalesce(max(version), 0) + 1 as version from public.workflow_template_versions where template_id = $1',
      [templateId],
    );
    const version = Number(next.rows[0]!.version);
    const created = await tx.query<{ id: string }>(
      `insert into public.workflow_template_versions (template_id, version, definition_hash, created_by)
       values ($1, $2, $3, auth.uid()) returning id`,
      [templateId, version, hash],
    );
    const versionId = created.rows[0]!.id;

    const stageIds = new Map<string, string>();
    for (const [position, stage] of def.stages.entries()) {
      const { rows } = await tx.query<{ id: string }>(
        `insert into public.workflow_stages
           (template_version_id, key, name, client_label, spine, position, step_mode, required_role,
            sla_hours, is_initial, is_terminal)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
        [
          versionId, stage.key, stage.name, stage.clientLabel, stage.spine, position,
          stage.mode ?? 'human', stage.requiredRole ?? 'operator', stage.slaHours ?? null,
          stage.initial ?? false, stage.terminal ?? false,
        ],
      );
      stageIds.set(stage.key, rows[0]!.id);

      for (const [sort, task] of (stage.tasks ?? []).entries()) {
        await tx.query(
          `insert into public.workflow_stage_tasks
             (template_version_id, stage_id, key, title, required_role, blocks_exit, sort)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [
            versionId, rows[0]!.id, task.key, task.title, task.requiredRole ?? 'operator',
            task.blocksExit ?? true, sort,
          ],
        );
      }
    }

    for (const t of def.transitions) {
      await tx.query(
        `insert into public.workflow_transitions
           (template_version_id, from_stage_id, to_stage_id, automated, requires_reason, guards)
         values ($1, $2, $3, $4, $5, $6)`,
        [
          versionId, stageIds.get(t.from), stageIds.get(t.to), t.automated ?? false,
          t.requiresReason ?? false, t.guards ?? [],
        ],
      );
    }

    await tx.query('select private.publish_workflow_version($1)', [versionId]);
    report.versionsPublished.push(`${def.key} v${version}`);
  }
  return report;
}

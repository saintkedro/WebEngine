import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '@eds/db/testing';
import {
  LAUNCH_PACKAGE_TEMPLATE,
  WORKFLOW_TEMPLATES,
  addTask,
  assignTask,
  cancelTask,
  completeTask,
  createProject,
  fundProjectPrototype,
  fundProjectVerified,
  getProject,
  holdProject,
  linkProjectBusiness,
  listTasks,
  listTimeline,
  recordApproval,
  setProjectOwner,
  syncWorkflowTemplates,
  transitionProject,
  type WorkflowDefinition,
} from '../src/index.ts';

// Prices and names here are test values. The workflow is exercised through the same
// service functions and database rules that the dashboard will use.

let t: TestDatabase;
let f: Fixtures;

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  await t.asService((tx) => syncWorkflowTemplates(tx, WORKFLOW_TEMPLATES));
});

afterAll(async () => {
  await t?.close();
});

const operator = () => f.staff.operator;
const admin = () => f.staff.admin;

async function newProject(template = 'launch_package', businessId: string | null = f.tenantA.businessId) {
  return t.asUser(operator(), (tx) =>
    createProject(tx, {
      templateKey: template,
      title: 'Test project',
      ownerUserId: operator(),
      businessId,
      prospectName: 'Test prospect',
    }),
  );
}

async function open(projectId: string, stage: string) {
  return rows<{ id: string; title: string }>(
    t.admin,
    `select pt.id, pt.title from public.project_tasks pt
       join public.workflow_stages s on s.id = pt.stage_id
      where pt.project_id = $1 and s.key = $2 and pt.status = 'open' order by pt.title`,
    [projectId, stage],
  );
}

async function closeAll(projectId: string, stage: string) {
  for (const task of await open(projectId, stage)) {
    await t.asUser(operator(), (tx) => completeTask(tx, task.id));
  }
}

const go = (projectId: string, stage: string, reason?: string, actor: string = operator()) =>
  t.asUser(actor, (tx) => transitionProject(tx, projectId, stage, reason));

async function stageOf(projectId: string) {
  return (await t.asUser(operator(), (tx) => getProject(tx, projectId)))!.stageKey;
}

async function paidOrder(businessId: string): Promise<string> {
  const [order] = await rows<{ id: string }>(
    t.admin,
    `insert into public.orders (business_id, status, currency, subtotal_minor, total_minor, totals_snapshot, paid_at)
     values ($1, 'paid', 'NGN', 0, 0, '{}'::jsonb, now()) returning id`,
    [businessId],
  );
  return order!.id;
}

describe('template sync', () => {
  it('publishes both templates as immutable version 1', async () => {
    const versions = await rows<{ key: string; version: number; status: string; hash: string | null }>(
      t.admin,
      `select t.key, v.version, v.status, v.definition_hash as hash
         from public.workflow_template_versions v join public.workflow_templates t on t.id = v.template_id
        order by t.key`,
    );
    expect(versions.map((v) => [v.key, v.version, v.status])).toEqual([
      ['custom_website', 1, 'published'],
      ['launch_package', 1, 'published'],
    ]);
    expect(versions.every((v) => v.hash?.length === 64)).toBe(true);
  });

  it('is idempotent and versions a changed definition', async () => {
    const again = await t.asService((tx) => syncWorkflowTemplates(tx, WORKFLOW_TEMPLATES));
    expect(again.unchanged).toEqual(['launch_package', 'custom_website']);
    expect(again.versionsPublished).toEqual([]);

    const changed: WorkflowDefinition = structuredClone(WORKFLOW_TEMPLATES[1]!);
    changed.key = 'sync_probe';
    const first = await t.asService((tx) => syncWorkflowTemplates(tx, [changed]));
    expect(first.versionsPublished).toEqual(['sync_probe v1']);
    changed.stages.find((s) => s.key === 'care')!.clientLabel = 'Ongoing care';
    const second = await t.asService((tx) => syncWorkflowTemplates(tx, [changed]));
    expect(second.versionsPublished).toEqual(['sync_probe v2']);
  });

  it('refuses to edit the definition of a published version', async () => {
    const [stage] = await rows<{ id: string }>(
      t.admin,
      `select s.id from public.workflow_stages s
         join public.workflow_template_versions v on v.id = s.template_version_id
         join public.workflow_templates tt on tt.id = v.template_id
        where tt.key = 'launch_package' and s.key = 'care'`,
    );
    const stageId = stage!.id;
    for (const sql of [
      `update public.workflow_stages set client_label = 'Changed' where id = $1`,
      `delete from public.workflow_stages where id = $1`,
      `update public.workflow_transitions set automated = not automated where from_stage_id = $1`,
    ]) {
      expect(await expectDenied(() => t.admin.query(sql, [stageId]))).toMatch(/immutable/);
    }
    expect(
      await expectDenied(() =>
        t.admin.query(
          `update public.workflow_template_versions set definition_hash = 'x' where status = 'published'`,
        ),
      ),
    ).toMatch(/immutable/);
  });

  it('only lets admin staff change definitions, and publishing validates the graph', async () => {
    expect(
      await expectDenied(() =>
        t.asUser(operator(), (tx) => syncWorkflowTemplates(tx, [{ ...LAUNCH_PACKAGE_TEMPLATE, key: 'by_operator' }])),
      ),
    ).toMatch(/row-level security|permission|immutable/i);

    const [tpl] = await rows<{ id: string }>(
      t.admin,
      `insert into public.workflow_templates (key, name) values ('bad_graph', 'Bad') returning id`,
    );
    const [ver] = await rows<{ id: string }>(
      t.admin,
      `insert into public.workflow_template_versions (template_id, version) values ($1, 1) returning id`,
      [tpl!.id],
    );
    await t.admin.query(
      `insert into public.workflow_stages (template_version_id, key, name, client_label, spine, position, is_initial)
       values ($1, 'only', 'Only', 'Only', 'lead', 0, true)`,
      [ver!.id],
    );
    expect(
      await expectDenied(() => t.asUser(admin(), (tx) => tx.query('select private.publish_workflow_version($1)', [ver!.id]))),
    ).toMatch(/terminal stage/);
    expect(
      await expectDenied(() =>
        t.admin.query(`update public.workflow_template_versions set status = 'published' where id = $1`, [ver!.id]),
      ),
    ).toMatch(/publish_workflow_version/);
  });
});

describe('creating projects', () => {
  it('starts at the initial stage with its tasks, a timeline entry and an audit event', async () => {
    const id = await newProject();
    const project = await t.asUser(operator(), (tx) => getProject(tx, id));
    expect(project).toMatchObject({ stageKey: 'lead', spine: 'lead', templateKey: 'launch_package', templateVersion: 1 });
    expect(project!.reference).toMatch(/^PRJ-\d{4}-\d{6}$/);
    expect((await open(id, 'lead')).map((r) => r.title)).toEqual(['Confirm the business and contact details']);

    const timeline = await t.asUser(operator(), (tx) => listTimeline(tx, id));
    expect(timeline.map((e) => e.kind)).toEqual(['created']);
    const audit = await rows(t.admin, `select actor_type from audit.audit_events where action = 'project.create' and entity_id = $1`, [id]);
    expect(audit).toEqual([{ actor_type: 'staff' }]);
  });

  it('is for staff only, with an accountable staff owner', async () => {
    const attempt = (actor: string, owner: string) =>
      t.asUser(actor, (tx) =>
        createProject(tx, { templateKey: 'launch_package', title: 'X', ownerUserId: owner, prospectName: 'Prospect' }),
      );
    await expectDenied(() => t.asAnon((tx) => createProject(tx, { templateKey: 'launch_package', title: 'X', ownerUserId: operator(), prospectName: 'Prospect' })));
    expect(await expectDenied(() => attempt(f.tenantA.owner, operator()))).toMatch(/only EDS staff/);
    expect(await expectDenied(() => attempt(f.staff.support, operator()))).toMatch(/only EDS staff/);
    expect(await expectDenied(() => attempt(operator(), f.staff.support))).toMatch(/operator role/);
    expect(await expectDenied(() => attempt(operator(), f.staff.inactiveAdmin))).toMatch(/active EDS staff/);
    expect(await expectDenied(() => attempt(operator(), f.tenantA.owner))).toMatch(/active EDS staff/);
  });

  it('needs a published template, and a business or a prospect', async () => {
    expect(
      await expectDenied(() =>
        t.asUser(operator(), (tx) =>
          createProject(tx, { templateKey: 'nope', title: 'X', ownerUserId: operator(), prospectName: 'Prospect' }),
        ),
      ),
    ).toMatch(/no published version/);
    expect(
      await expectDenied(() =>
        t.asUser(operator(), (tx) => createProject(tx, { templateKey: 'launch_package', title: 'X', ownerUserId: operator() })),
      ),
    ).toMatch(/projects_check|violates check/);
  });

  it('cannot be written around the workflow functions, even by the service role', async () => {
    const id = await newProject();
    const [stage] = await rows<{ id: string }>(
      t.admin,
      `select s.id from public.workflow_stages s join public.projects p on p.template_version_id = s.template_version_id
        where p.id = $1 and s.key = 'care'`,
      [id],
    );
    const hostile = [
      `update public.projects set current_stage_id = '${stage!.id}' where id = '${id}'`,
      `update public.projects set funded_at = now(), funding_mode = 'prototype_manual', funding_note = 'sneaky direct write' where id = '${id}'`,
      `update public.projects set owner_user_id = '${f.staff.admin}' where id = '${id}'`,
      `update public.projects set on_hold = true, hold_reason = 'sneaky' where id = '${id}'`,
      `update public.projects set reference = 'PRJ-X' where id = '${id}'`,
      `delete from public.projects where id = '${id}'`,
      `insert into public.project_events (project_id, kind, actor_type) values ('${id}', 'created', 'system')`,
      `update public.project_tasks set status = 'done', completed_at = now() where project_id = '${id}'`,
      `delete from public.project_tasks where project_id = '${id}'`,
    ];
    for (const sql of hostile) {
      await expectDenied(() => t.asService((tx) => tx.query(sql)));
      // Staff and customers hold no write privilege at all.
      await expectDenied(() => t.asUser(operator(), (tx) => tx.query(sql)));
      await expectDenied(() => t.asUser(f.tenantA.owner, (tx) => tx.query(sql)));
    }
    expect(await stageOf(id)).toBe('lead');
  });

  it('keeps the event history append only', async () => {
    const id = await newProject();
    await expectDenied(() => t.admin.query(`update public.project_events set reason = 'x' where project_id = $1`, [id]));
    await expectDenied(() => t.admin.query(`delete from public.project_events where project_id = $1`, [id]));
  });
});

describe('transitions on the launch package', () => {
  it('rejects illegal moves and keeps the stage unchanged', async () => {
    const id = await newProject();
    expect(await expectDenied(() => go(id, 'published'))).toMatch(/illegal workflow transition/);
    expect(await expectDenied(() => go(id, 'no_such_stage'))).toMatch(/does not exist/);
    expect(await stageOf(id)).toBe('lead');
  });

  it('blocks leaving a stage while a blocking task is open', async () => {
    const id = await newProject();
    expect(await expectDenied(() => go(id, 'quoted'))).toMatch(/open blocking tasks/);
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    expect(await stageOf(id)).toBe('quoted');
    expect((await open(id, 'quoted')).map((r) => r.title)).toEqual(['Issue the quote to the client']);
  });

  it('holds the Funded gate: nothing after acceptance starts without funding', async () => {
    const id = await newProject();
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    await closeAll(id, 'quoted');
    await go(id, 'payment_pending');
    // Neither staff nor the system can step into "funded" until funding has been recorded.
    expect(await expectDenied(() => go(id, 'payment_verified'))).toMatch(/not funded/);
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'payment_verified')))).toMatch(/not funded/);
    expect(await stageOf(id)).toBe('payment_pending');
  });

  it('funds by prototype only through an admin, with a reason, and labels it', async () => {
    const id = await newProject();
    expect(await expectDenied(() => t.asUser(operator(), (tx) => fundProjectPrototype(tx, id, 'operator tries this')))).toMatch(/requires an admin/);
    expect(await expectDenied(() => t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'short')))).toMatch(/reason of at least 10/);
    await t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'Prototype run: no real payment taken'));
    const project = await t.asUser(operator(), (tx) => getProject(tx, id));
    expect(project).toMatchObject({ fundingMode: 'prototype_manual' });
    expect(project!.fundedAt).not.toBeNull();
    expect(await expectDenied(() => t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'Second attempt to fund')))).toMatch(/already funded/);

    const [event] = await rows<{ payload: { mode: string; label: string } }>(
      t.admin,
      `select payload from public.project_events where project_id = $1 and kind = 'funded'`,
      [id],
    );
    expect(event!.payload).toMatchObject({ mode: 'prototype_manual', label: 'Prototype: not a verified payment' });
  });

  it('funds from verified payment only for the server and a paid order of the same business', async () => {
    const id = await newProject();
    const orderA = await paidOrder(f.tenantA.businessId);
    const orderB = await paidOrder(f.tenantB.businessId);
    const [pending] = await rows<{ id: string }>(
      t.admin,
      `insert into public.orders (business_id, currency, subtotal_minor, total_minor, totals_snapshot)
       values ($1, 'NGN', 0, 0, '{}'::jsonb) returning id`,
      [f.tenantA.businessId],
    );

    expect(await expectDenied(() => t.asUser(admin(), (tx) => fundProjectVerified(tx, id, orderA)))).toMatch(/permission denied|server only/);
    expect(await expectDenied(() => t.asService((tx) => fundProjectVerified(tx, id, orderB)))).toMatch(/belong to the business/);
    expect(await expectDenied(() => t.asService((tx) => fundProjectVerified(tx, id, pending!.id)))).toMatch(/no verified payment/);
    await t.asService((tx) => fundProjectVerified(tx, id, orderA));
    expect(await t.asUser(operator(), (tx) => getProject(tx, id))).toMatchObject({ fundingMode: 'verified_payment' });
    expect(await expectDenied(() => t.asService((tx) => fundProjectVerified(tx, id, orderA)))).toMatch(/already funded/);
  });

  it('runs the whole launch package end to end, with the client label on every step', async () => {
    const id = await newProject();
    const order = await paidOrder(f.tenantA.businessId);
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    await closeAll(id, 'quoted');
    await go(id, 'payment_pending');
    await t.asService((tx) => fundProjectVerified(tx, id, order));

    // Automated steps may be driven by the system.
    for (const stage of [
      'payment_verified', 'provisioned', 'onboarding_in_progress', 'content_submitted', 'theme_selected',
      'generation_queued', 'generated', 'auto_qa', 'human_review',
    ]) {
      await t.asService((tx) => transitionProject(tx, id, stage));
    }
    // Human review has two blocking tasks.
    expect((await open(id, 'human_review')).length).toBe(2);
    expect(await expectDenied(() => go(id, 'awaiting_customer_approval'))).toMatch(/open blocking tasks/);
    await closeAll(id, 'human_review');
    await go(id, 'awaiting_customer_approval');

    // No approval, no move to the domain stage, for staff or system.
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'awaiting_domain')))).toMatch(/needs an approval/);
    await t.asUser(f.tenantA.owner, (tx) =>
      recordApproval(tx, { projectId: id, subject: 'website', versionRef: 'preview-sha256:abc123', decision: 'approved' }),
    );
    for (const stage of ['awaiting_domain', 'domain_verified', 'published']) {
      await t.asService((tx) => transitionProject(tx, id, stage));
    }
    expect((await open(id, 'published')).length).toBe(4);
    expect(await expectDenied(() => go(id, 'handover_complete'))).toMatch(/open blocking tasks/);
    await closeAll(id, 'published');
    await go(id, 'handover_complete');
    await go(id, 'care');
    expect(await expectDenied(() => go(id, 'closed'))).toMatch(/requires a reason/);
    await go(id, 'closed', 'Client ended the care plan');

    const project = await t.asUser(operator(), (tx) => getProject(tx, id));
    expect(project).toMatchObject({ stageKey: 'closed' });
    expect(project!.closedAt).not.toBeNull();
    const audit = await rows<{ n: number }>(
      t.admin,
      `select count(*)::int as n from audit.audit_events where action = 'project.transition' and entity_id = $1`,
      [id],
    );
    expect(audit[0]!.n).toBe(18);
  });

  it('keeps the system to automated transitions and staff to their own', async () => {
    const id = await newProject();
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'quoted')))).toMatch(/not automated/);
    expect(await expectDenied(() => go(id, 'quoted', undefined, f.staff.support))).toMatch(/only EDS staff/);
    expect(await expectDenied(() => go(id, 'quoted', undefined, f.tenantA.owner))).toMatch(/only EDS staff/);
    expect(await expectDenied(() => t.asAnon((tx) => transitionProject(tx, id, 'quoted')))).toBeTruthy();
  });

  it('requires a reason where the template says so', async () => {
    const id = await newProject();
    expect(await expectDenied(() => go(id, 'cancelled'))).toMatch(/requires a reason/);
    await go(id, 'cancelled', 'Client withdrew before quote');
    expect(await t.asUser(operator(), (tx) => getProject(tx, id))).toMatchObject({ stageKey: 'cancelled' });
    expect(await expectDenied(() => go(id, 'quoted'))).toMatch(/illegal workflow transition/);
  });

  it('refuses to start production before a business is linked', async () => {
    const id = await newProject('launch_package', null);
    const order = await paidOrder(f.tenantB.businessId);
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    await closeAll(id, 'quoted');
    await go(id, 'payment_pending');
    // Verified funding itself needs the business; prototype funding does not.
    expect(await expectDenied(() => t.asService((tx) => fundProjectVerified(tx, id, order)))).toMatch(/belong to the business/);
    await t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'Prototype: staff-recorded for this test'));
    await t.asService((tx) => transitionProject(tx, id, 'payment_verified'));
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'provisioned')))).toMatch(/business must be linked/);

    expect(await expectDenied(() => t.asUser(operator(), (tx) => linkProjectBusiness(tx, id, f.tenantA.businessId)))).toMatch(/requires an admin/);
    await t.asUser(admin(), (tx) => linkProjectBusiness(tx, id, f.tenantA.businessId));
    expect(await expectDenied(() => t.asUser(admin(), (tx) => linkProjectBusiness(tx, id, f.tenantB.businessId)))).toMatch(/already linked/);
    await t.asService((tx) => transitionProject(tx, id, 'provisioned'));
    expect(await stageOf(id)).toBe('provisioned');
  });

  it('blocks moves while on hold, and resuming restores them', async () => {
    const id = await newProject();
    await closeAll(id, 'lead');
    expect(await expectDenied(() => t.asUser(operator(), (tx) => holdProject(tx, id, true)))).toMatch(/requires a reason/);
    expect(await expectDenied(() => t.asUser(f.staff.support, (tx) => holdProject(tx, id, true, 'Waiting for client')))).toMatch(/only EDS staff/);
    await t.asUser(operator(), (tx) => holdProject(tx, id, true, 'Waiting for the client'));
    expect(await expectDenied(() => go(id, 'quoted'))).toMatch(/on hold/);
    await t.asUser(operator(), (tx) => holdProject(tx, id, false));
    await go(id, 'quoted');
    expect(await stageOf(id)).toBe('quoted');
  });

  it('pins each project to the template version it started on', async () => {
    const id = await newProject();
    const changed: WorkflowDefinition = structuredClone(LAUNCH_PACKAGE_TEMPLATE);
    changed.stages.find((s) => s.key === 'lead')!.clientLabel = 'Enquiry received';
    await t.asService((tx) => syncWorkflowTemplates(tx, [changed]));

    const old = await t.asUser(operator(), (tx) => getProject(tx, id));
    expect(old).toMatchObject({ templateVersion: 1, clientLabel: 'Request received' });
    const fresh = await newProject();
    expect(await t.asUser(operator(), (tx) => getProject(tx, fresh))).toMatchObject({
      templateVersion: 2,
      clientLabel: 'Enquiry received',
    });
    // Reverting is a change too: it becomes version 3, so later tests see the standard labels.
    const reverted = await t.asService((tx) => syncWorkflowTemplates(tx, [LAUNCH_PACKAGE_TEMPLATE]));
    expect(reverted.versionsPublished).toEqual(['launch_package v3']);
  });
});

describe('the custom website template', () => {
  it('moves through proposal, deposit and design with its own gates', async () => {
    const id = await newProject('custom_website');
    await closeAll(id, 'lead');
    await go(id, 'discovery');
    expect(await expectDenied(() => go(id, 'proposal'))).toMatch(/open blocking tasks/);
    await closeAll(id, 'discovery');
    await go(id, 'proposal');
    await closeAll(id, 'proposal');
    await go(id, 'accepted');
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'deposit_paid')))).toMatch(/not funded/);
    await t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'Prototype: deposit not really taken'));
    await t.asService((tx) => transitionProject(tx, id, 'deposit_paid'));
    await go(id, 'design');
    await go(id, 'design_approval');
    expect(await expectDenied(() => go(id, 'build'))).toMatch(/needs an approval/);
    await go(id, 'design', 'Client asked for a calmer palette');
    expect((await open(id, 'design')).length).toBe(0);
  });
});

describe('tasks and assignment', () => {
  it('lets anyone on the team take work, but only the owner or an admin hand it out', async () => {
    const id = await newProject();
    const [task] = await open(id, 'lead');

    expect(await expectDenied(() => t.asUser(f.tenantA.owner, (tx) => assignTask(tx, task!.id, operator())))).toMatch(/only EDS staff/);
    // Support cannot act at all (read-only role).
    expect(await expectDenied(() => t.asUser(f.staff.support, (tx) => assignTask(tx, task!.id, f.staff.support)))).toMatch(/only EDS staff/);
    // A task needing admin capability cannot go to an operator.
    const adminTask = await t.asUser(operator(), (tx) => addTask(tx, { projectId: id, title: 'Approve refund', requiredRole: 'admin' }));
    expect(await expectDenied(() => t.asUser(operator(), (tx) => assignTask(tx, adminTask, operator())))).toMatch(/at least the admin role/);
    await t.asUser(operator(), (tx) => assignTask(tx, task!.id, operator()));
    await t.asUser(admin(), (tx) => assignTask(tx, adminTask, admin()));

    const tasks = await t.asUser(operator(), (tx) => listTasks(tx, id));
    expect(tasks.find((x) => x.id === task!.id)!.assigneeUserId).toBe(operator());
    expect(tasks.find((x) => x.id === adminTask)!.assigneeUserId).toBe(admin());
  });

  it('stops other staff from closing or reassigning work they are not responsible for', async () => {
    const id = await t.asUser(admin(), (tx) =>
      createProject(tx, { templateKey: 'launch_package', title: 'Admin owned', ownerUserId: admin(), prospectName: 'Prospect' }),
    );
    const taskId = await t.asUser(admin(), (tx) => addTask(tx, { projectId: id, title: 'Chase client', assigneeUserId: admin() }));
    expect(await expectDenied(() => t.asUser(operator(), (tx) => completeTask(tx, taskId)))).toMatch(/only the assignee/);
    expect(await expectDenied(() => t.asUser(operator(), (tx) => assignTask(tx, taskId, f.staff.superAdmin)))).toMatch(/only the project owner/);
    await t.asUser(admin(), (tx) => completeTask(tx, taskId, 'Done by phone'));
    expect(await expectDenied(() => t.asUser(admin(), (tx) => completeTask(tx, taskId)))).toMatch(/already done/);
  });

  it('needs a reason to cancel a task, and records who closed it', async () => {
    const id = await newProject();
    const taskId = await t.asUser(operator(), (tx) => addTask(tx, { projectId: id, title: 'Extra check', assigneeUserId: operator() }));
    expect(await expectDenied(() => t.asUser(operator(), (tx) => cancelTask(tx, taskId, '')))).toMatch(/requires a reason/);
    await t.asUser(operator(), (tx) => cancelTask(tx, taskId, 'Not needed any more'));
    const [row] = await rows<{ status: string; completed_by: string }>(
      t.admin,
      `select status, completed_by from public.project_tasks where id = $1`,
      [taskId],
    );
    expect(row).toEqual({ status: 'cancelled', completed_by: operator() });
  });

  it('hands over project ownership only by the owner or an admin, to eligible staff', async () => {
    const id = await newProject();
    expect(await expectDenied(() => t.asUser(admin(), (tx) => setProjectOwner(tx, id, f.staff.support)))).toMatch(/operator role/);
    expect(await expectDenied(() => t.asUser(f.staff.support, (tx) => setProjectOwner(tx, id, admin())))).toMatch(/only EDS staff/);
    await t.asUser(admin(), (tx) => setProjectOwner(tx, id, admin(), 'Holiday cover'));
    expect(await t.asUser(operator(), (tx) => getProject(tx, id))).toMatchObject({ ownerUserId: admin() });
    // The operator is no longer the owner, so cannot hand it back.
    expect(await expectDenied(() => t.asUser(operator(), (tx) => setProjectOwner(tx, id, operator())))).toMatch(/current owner or an admin/);
  });
});

describe('approvals', () => {
  async function awaitingApproval() {
    const id = await newProject();
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    await closeAll(id, 'quoted');
    await go(id, 'payment_pending');
    await t.asUser(admin(), (tx) => fundProjectPrototype(tx, id, 'Prototype: approvals test funding'));
    for (const stage of [
      'payment_verified', 'provisioned', 'onboarding_in_progress', 'content_submitted', 'theme_selected',
      'generation_queued', 'generated', 'auto_qa', 'awaiting_customer_approval',
    ]) {
      await t.asService((tx) => transitionProject(tx, id, stage));
    }
    return id;
  }

  it('records who, when and exactly which version the client approved', async () => {
    const id = await awaitingApproval();
    await t.asUser(f.tenantA.owner, (tx) =>
      recordApproval(tx, { projectId: id, subject: 'website', versionRef: 'preview-sha256:v1', decision: 'approved' }),
    );
    const [a] = await rows<Record<string, unknown>>(
      t.admin,
      `select decided_by, recorded_by_staff, version_ref, decision, subject from public.project_approvals where project_id = $1`,
      [id],
    );
    expect(a).toEqual({
      decided_by: f.tenantA.owner, recorded_by_staff: null, version_ref: 'preview-sha256:v1',
      decision: 'approved', subject: 'website',
    });
    await expectDenied(() => t.admin.query(`update public.project_approvals set decision = 'changes_requested' where project_id = $1`, [id]));
    await t.asService((tx) => transitionProject(tx, id, 'awaiting_domain'));
  });

  it('lets only the owner of the right business approve, and only at the approval stage', async () => {
    const id = await awaitingApproval();
    const input = { projectId: id, subject: 'website', versionRef: 'preview-sha256:v1', decision: 'approved' as const };
    for (const who of [f.tenantA.editor, f.tenantA.viewer, f.tenantA.pendingInvitee, f.tenantB.owner, f.outsider]) {
      expect(await expectDenied(() => t.asUser(who, (tx) => recordApproval(tx, input)))).toMatch(/only the business owner/);
    }
    await expectDenied(() => t.asAnon((tx) => recordApproval(tx, input)));
    await expectDenied(() => t.asService((tx) => recordApproval(tx, input)));

    const early = await newProject();
    expect(await expectDenied(() => t.asUser(f.tenantA.owner, (tx) => recordApproval(tx, { ...input, projectId: early })))).toMatch(
      /awaits client approval/,
    );
  });

  it('needs a comment to request changes, and a stale approval does not count after changes', async () => {
    const id = await awaitingApproval();
    const ask = (comment?: string) =>
      t.asUser(f.tenantA.owner, (tx) =>
        recordApproval(tx, { projectId: id, subject: 'website', versionRef: 'preview-sha256:v1', decision: 'changes_requested', comment }),
      );
    expect(await expectDenied(() => ask())).toMatch(/projects_check|approvals_check|violates check/);
    await ask('Please make the logo larger');
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'awaiting_domain')))).toMatch(/needs an approval/);
    await t.asService((tx) => transitionProject(tx, id, 'changes_requested'));
    await t.asService((tx) => transitionProject(tx, id, 'content_submitted'));
    for (const stage of ['theme_selected', 'generation_queued', 'generated', 'auto_qa', 'awaiting_customer_approval']) {
      await t.asService((tx) => transitionProject(tx, id, stage));
    }
    // Back at the approval stage: the earlier "changes requested" must not pass the guard.
    expect(await expectDenied(() => t.asService((tx) => transitionProject(tx, id, 'awaiting_domain')))).toMatch(/needs an approval/);
  });

  it('lets staff record an offline approval only with a reason and evidence, marked as staff', async () => {
    const id = await awaitingApproval();
    const record = (extra: object) =>
      t.asUser(operator(), (tx) =>
        recordApproval(tx, { projectId: id, subject: 'website', versionRef: 'preview-sha256:v1', decision: 'approved', ...extra }),
      );
    await expectDenied(() => record({}));
    await expectDenied(() => record({ staffReason: 'Client said yes on a call' }));
    await record({ staffReason: 'Client confirmed by phone on Monday', evidenceRef: 'call-note-123' });
    const [a] = await rows<{ decided_by: string | null; recorded_by_staff: string }>(
      t.admin,
      `select decided_by, recorded_by_staff from public.project_approvals where project_id = $1`,
      [id],
    );
    expect(a).toEqual({ decided_by: null, recorded_by_staff: operator() });
    const [event] = await rows<{ payload: { recorded_by_staff: boolean } }>(
      t.admin,
      `select payload from public.project_events where project_id = $1 and kind = 'approval'`,
      [id],
    );
    expect(event!.payload.recorded_by_staff).toBe(true);
    await t.asService((tx) => transitionProject(tx, id, 'awaiting_domain'));
  });
});

describe('visibility', () => {
  it('shows staff everything and clients only client-visible history in client labels', async () => {
    const id = await newProject();
    await closeAll(id, 'lead');
    await go(id, 'quoted');
    await t.asUser(operator(), (tx) => holdProject(tx, id, true, 'Internal: waiting for finance'));

    const staff = await t.asUser(f.staff.support, (tx) => listTimeline(tx, id));
    expect(staff.map((e) => e.kind)).toEqual(['created', 'task_completed', 'transition', 'hold']);

    const client = await t.asUser(f.tenantA.owner, (tx) => listTimeline(tx, id));
    expect(client.map((e) => e.kind)).toEqual(['transition']);
    expect(client[0]).toMatchObject({ fromLabel: 'Request received', toLabel: 'Quote sent', reason: null });
    const raw = await t.asUser(f.tenantA.viewer, (tx) =>
      tx.query(`select from_stage_key, to_stage_key, payload, actor_user_id from public.project_timeline where project_id = $1`, [id]),
    );
    expect(raw.rows).toEqual([{ from_stage_key: null, to_stage_key: null, payload: null, actor_user_id: null }]);

    for (const who of [f.tenantB.owner, f.outsider, f.tenantA.pendingInvitee]) {
      expect(await t.asUser(who, (tx) => listTimeline(tx, id))).toEqual([]);
    }
    await expectDenied(() => t.asAnon((tx) => listTimeline(tx, id)));
  });

  it('keeps the project tables themselves staff-only', async () => {
    await newProject();
    for (const table of ['projects', 'project_events', 'project_tasks', 'project_approvals', 'workflow_stages']) {
      const asOwner = await t.asUser(f.tenantA.owner, (tx) => tx.query(`select 1 from public.${table}`));
      expect(asOwner.rows, table).toEqual([]);
      await expectDenied(() => t.asAnon((tx) => tx.query(`select 1 from public.${table}`)));
      const asSupport = await t.asUser(f.staff.support, (tx) => tx.query(`select 1 from public.${table}`));
      expect(asSupport.rows.length, table).toBeGreaterThan(0);
    }
  });

  it('audits every state change with the right actor type', async () => {
    const actions = await rows<{ action: string }>(
      t.admin,
      `select distinct action from audit.audit_events where action like 'project.%' or action like 'workflow.%' order by 1`,
    );
    expect(actions.map((a) => a.action)).toEqual(
      expect.arrayContaining([
        'project.create', 'project.transition', 'project.fund_prototype', 'project.fund_verified',
        'project.hold', 'project.resume', 'project.link_business', 'project.task_add',
        'project.task_assign', 'project.task_complete', 'project.task_cancel', 'project.approval',
        'project.owner_change', 'workflow.publish',
      ]),
    );
    const system = await rows(
      t.admin,
      `select 1 from audit.audit_events where action = 'project.transition' and actor_type = 'system' limit 1`,
    );
    expect(system.length).toBe(1);
  });
});

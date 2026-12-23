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
  WORKFLOW_TEMPLATES,
  createProject,
  getProject,
  invitationState,
  listInvitations,
  listProjects,
  listTimeline,
  provisionBusiness,
  recordInvitationDelivery,
  reissueOwnerInvitation,
  slugFromName,
  syncWorkflowTemplates,
  type ProvisionBusinessInput,
} from '../src/index.ts';

let t: TestDatabase;
let f: Fixtures;
let counter = 0;

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  await t.admin.query(`insert into public.industries (key, name) values ('restaurants_food', 'Food and restaurants')`);
  await t.asService((tx) => syncWorkflowTemplates(tx, WORKFLOW_TEMPLATES));
});

afterAll(async () => {
  await t?.close();
});

const operator = () => f.staff.operator;

async function newProject(template = 'launch_package') {
  return t.asUser(operator(), (tx) =>
    createProject(tx, { templateKey: template, title: 'Provisioning test', ownerUserId: operator(), prospectName: 'Ada Foods' }),
  );
}

function details(projectId: string, overrides: Partial<ProvisionBusinessInput> = {}): ProvisionBusinessInput {
  counter += 1;
  return {
    projectId,
    displayName: `Ada Foods ${counter}`,
    slug: `ada-foods-${counter}`,
    industryKey: 'restaurants_food',
    ownerEmail: `owner-${counter}@client.test`,
    contactPhone: '+234 800 000 0000',
    city: 'Lagos',
    ...overrides,
  };
}

const provision = (input: ProvisionBusinessInput, actor: string = operator()) =>
  t.asUser(actor, (tx) => provisionBusiness(tx, input));

const accept = (userId: string) =>
  t.asUser(userId, async (tx) => (await rows<{ n: number }>(tx, 'select private.accept_my_invitations() as n'))[0]!.n, 'aal1');

describe('provisioning a business from a project', () => {
  it('is refused to customers, support staff, outsiders and staff without MFA', async () => {
    const projectId = await newProject();
    for (const actor of [f.tenantA.owner, f.staff.support, f.outsider]) {
      expect(await expectDenied(() => provision(details(projectId), actor))).toMatch(/only EDS staff/);
    }
    expect(
      await expectDenied(() => t.asUser(operator(), (tx) => provisionBusiness(tx, details(projectId)), 'aal1')),
    ).toMatch(/only EDS staff/);
  });

  it('creates the business with no members, links the project and records an owner invitation', async () => {
    const projectId = await newProject();
    const input = details(projectId, { ownerEmail: 'Owner.Mixed@Client.Test' });
    const businessId = await provision(input);

    const project = await t.asUser(operator(), (tx) => getProject(tx, projectId));
    expect(project?.businessId).toBe(businessId);
    const [business] = await rows<{ display_name: string; slug: string; status: string; city: string }>(
      t.admin,
      'select display_name, slug::text as slug, status, city from public.businesses where id = $1',
      [businessId],
    );
    expect(business).toEqual({ display_name: input.displayName, slug: input.slug, status: 'prospect', city: 'Lagos' });
    expect(await rows(t.admin, 'select 1 from public.business_memberships where business_id = $1', [businessId])).toEqual([]);

    const invitations = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(invitations).toHaveLength(1);
    expect(invitations[0]).toMatchObject({ email: 'owner.mixed@client.test', status: 'recorded', sendCount: 0, projectId });
    expect(invitationState(invitations[0]!)).toBe('recorded');

    const timeline = await t.asUser(operator(), (tx) => listTimeline(tx, projectId));
    expect(timeline.map((e) => e.kind)).toEqual(['created', 'business_provisioned']);
    const [event] = await rows<{ payload: { early: boolean } }>(
      t.admin,
      `select payload from public.project_events where project_id = $1 and kind = 'business_provisioned'`,
      [projectId],
    );
    expect(event!.payload.early).toBe(true);

    const [audit] = await rows<{ actor_type: string; actor_user_id: string }>(
      t.admin,
      `select actor_type, actor_user_id from audit.audit_events where action = 'business.provision' and business_id = $1`,
      [businessId],
    );
    expect(audit).toEqual({ actor_type: 'staff', actor_user_id: operator() });
  });

  it('shows provisioned projects in the staff queue with their business', async () => {
    const projectId = await newProject('custom_website');
    const input = details(projectId);
    await provision(input);
    const queue = await t.asUser(operator(), (tx) => listProjects(tx));
    expect(queue.find((p) => p.id === projectId)).toMatchObject({ businessName: input.displayName, templateKey: 'custom_website' });
    expect(await t.asUser(f.tenantA.owner, (tx) => listProjects(tx))).toEqual([]);
  });

  it('provisions a project once, refuses unknown industries and taken slugs', async () => {
    const projectId = await newProject();
    const first = details(projectId);
    await provision(first);
    expect(await expectDenied(() => provision(details(projectId)))).toMatch(/already has a business/);

    const other = await newProject();
    expect(await expectDenied(() => provision(details(other, { industryKey: 'no_such_industry' })))).toMatch(/unknown industry/);
    expect(await expectDenied(() => provision(details(other, { slug: first.slug })))).toMatch(/duplicate|unique/);
    expect(await expectDenied(() => provision(details(other, { ownerEmail: 'not-an-email' })))).toMatch(/check/);
  });

  it('refuses a closed project', async () => {
    const projectId = await newProject('custom_website');
    await t.asUser(operator(), (tx) => tx.query(`select private.transition_project($1, 'cancelled', 'Client withdrew')`, [projectId]));
    expect(await expectDenied(() => provision(details(projectId)))).toMatch(/is closed/);
  });
});

describe('owner invitations', () => {
  it('records delivery outcomes from staff only, and extends the expiry when sent', async () => {
    const projectId = await newProject();
    const businessId = await provision(details(projectId));
    const [invitation] = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));

    expect(
      await expectDenied(() => t.asUser(f.tenantA.owner, (tx) => recordInvitationDelivery(tx, invitation!.id, 'sent'))),
    ).toMatch(/only EDS staff/);
    expect(
      await expectDenied(() => t.asUser(f.tenantA.owner, (tx) => tx.query('update public.business_invitations set status = $1', ['sent']))),
    ).toMatch(/permission denied/);

    await t.asUser(operator(), (tx) => recordInvitationDelivery(tx, invitation!.id, 'failed', 'rate limited'));
    let [current] = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(current).toMatchObject({ status: 'recorded', sendCount: 0, lastDeliveryOutcome: 'failed', lastDeliveryDetail: 'rate limited' });

    await t.asUser(operator(), (tx) => recordInvitationDelivery(tx, invitation!.id, 'sent'));
    [current] = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(current).toMatchObject({ status: 'sent', sendCount: 1, lastDeliveryOutcome: 'sent', lastDeliveryDetail: null });
    expect(current!.lastSentAt).not.toBeNull();
    const timeline = await t.asUser(operator(), (tx) => listTimeline(tx, projectId));
    expect(timeline.map((e) => e.kind)).toContain('invitation_sent');
  });

  it('is accepted only by the invited, confirmed address, which becomes the owner', async () => {
    const projectId = await newProject();
    const input = details(projectId);
    const businessId = await provision(input);

    const stranger = await t.createAuthUser('stranger@client.test');
    expect(await accept(stranger)).toBe(0);

    const unconfirmed = await t.createAuthUser(input.ownerEmail.toUpperCase());
    await t.admin.query('update auth.users set email_confirmed_at = null where id = $1', [unconfirmed]);
    expect(await accept(unconfirmed)).toBe(0);
    await t.admin.query('delete from auth.users where id = $1', [unconfirmed]);

    const owner = await t.createAuthUser(input.ownerEmail);
    expect(await accept(owner)).toBe(1);
    const [membership] = await rows<{ role: string; accepted: boolean }>(
      t.admin,
      'select role, accepted_at is not null as accepted from public.business_memberships where business_id = $1 and user_id = $2',
      [businessId, owner],
    );
    expect(membership).toEqual({ role: 'owner', accepted: true });
    const [invitation] = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(invitation).toMatchObject({ status: 'accepted' });

    // The new owner sees their business and the client-visible timeline entry.
    const seen = await t.asUser(owner, (tx) => rows<{ id: string }>(tx, 'select id from public.businesses'));
    expect(seen.map((b) => b.id)).toEqual([businessId]);
    const timeline = await t.asUser(owner, (tx) => listTimeline(tx, projectId));
    expect(timeline.map((e) => e.kind)).toEqual(['owner_joined']);

    expect(await accept(owner)).toBe(0);
    expect(await accept(stranger)).toBe(0);
  });

  it('does not accept an expired invitation', async () => {
    const projectId = await newProject();
    const input = details(projectId);
    const businessId = await provision(input);
    await t.admin.query(`update public.business_invitations set expires_at = now() - interval '1 minute' where business_id = $1`, [
      businessId,
    ]);
    const [invitation] = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(invitationState(invitation!)).toBe('expired');

    const owner = await t.createAuthUser(input.ownerEmail);
    expect(await accept(owner)).toBe(0);
    expect(await rows(t.admin, 'select 1 from public.business_memberships where business_id = $1', [businessId])).toEqual([]);
  });

  it('reissues to a corrected address, and refuses once an owner has joined', async () => {
    const projectId = await newProject();
    const businessId = await provision(details(projectId, { ownerEmail: 'typo@client.test' }));

    expect(
      await expectDenied(() => t.asUser(operator(), (tx) => reissueOwnerInvitation(tx, businessId, 'right@client.test', 'no'))),
    ).toMatch(/requires a reason/);
    await t.asUser(operator(), (tx) => reissueOwnerInvitation(tx, businessId, 'right@client.test', 'Typo in the address'));
    const invitations = await t.asUser(operator(), (tx) => listInvitations(tx, businessId));
    expect(invitations.map((i) => [i.email, i.status])).toEqual([
      ['right@client.test', 'recorded'],
      ['typo@client.test', 'revoked'],
    ]);
    expect(invitations[0]!.projectId).toBe(projectId);

    const wrong = await t.createAuthUser('typo@client.test');
    expect(await accept(wrong)).toBe(0);
    const right = await t.createAuthUser('right@client.test');
    expect(await accept(right)).toBe(1);

    expect(
      await expectDenied(() => t.asUser(operator(), (tx) => reissueOwnerInvitation(tx, businessId, 'x@client.test', 'Owner changed'))),
    ).toMatch(/already has an owner/);
  });
});

describe('slugFromName', () => {
  it('makes URL-safe slugs', () => {
    expect(slugFromName('Mama Ada’s Kitchen & Grill')).toBe('mama-ada-s-kitchen-and-grill');
    expect(slugFromName('  Ọ̀run Hotels  ')).toBe('orun-hotels');
    expect(slugFromName('!!')).toBe('');
    expect(slugFromName('a'.repeat(80))).toHaveLength(63);
  });
});

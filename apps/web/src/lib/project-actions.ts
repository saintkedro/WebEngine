'use server';

import { redirect, unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { createStarterWebsite, WebsiteError } from '@eds/domain-content';
import {
  SLUG_PATTERN,
  createProject,
  getProject,
  listInvitations,
  provisionBusiness,
  recordInvitationDelivery,
  reissueOwnerInvitation,
  slugFromName,
  type ProvisionBusinessInput,
} from '@eds/domain-workflow';
import { createLogger } from '@eds/observability';
import { runAs } from './db.server.ts';
import { invitationEmailConfigured, sendOwnerInvitation } from './invitations.server.ts';
import { actorFor, requireStaff, type Session } from './session.server.ts';

// EDS Admin project and provisioning actions. Each one checks the staff session first, and the
// database checks the role again and audits the change. The starter website is written by the
// service role only after the staff check, and invitation emails are sent only when Supabase
// Auth admin access is configured; otherwise the invitation is recorded and shown as not sent.

const log = createLogger({ service: 'web.projects' });

const text = (value: FormDataEntryValue | null, max = 200): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';
const optional = (value: FormDataEntryValue | null, max = 200): string | null => text(value, max) || null;

function go(path: string, kind: 'notice' | 'error', message: string): never {
  redirect(`${path}${path.includes('?') ? '&' : '?'}${kind}=${encodeURIComponent(message.slice(0, 300))}`);
}

async function staff(): Promise<Session> {
  const access = await requireStaff('production.manage');
  if (access.status !== 'ok') redirect('/');
  return access.session;
}

/** A message staff can act on. Database rule messages are already written for people. */
function explain(error: unknown): string {
  if (error instanceof WebsiteError) return error.message;
  const e = error as { code?: string; message?: string; constraint_name?: string };
  const message = e.message ?? '';
  if (e.code === '23505' && /slug/.test(`${e.constraint_name ?? ''} ${message}`)) {
    return 'That business web name is already taken. Choose another.';
  }
  if (e.code === '23514' && /violates check constraint/.test(message)) {
    if (/email/.test(message)) return 'Enter a valid email address.';
    if (/slug/.test(message)) return 'The business web name may use lower-case letters, numbers and hyphens only.';
    return 'Some details are not valid. Check the form and try again.';
  }
  if (['23514', '42501', '22023', 'P0001', 'P0002'].includes(e.code ?? '') && message) {
    return message.charAt(0).toUpperCase() + message.slice(1) + '.';
  }
  log.error('project action failed', { error: message || String(error) });
  return 'Something went wrong. Please try again.';
}

const businessDetails = z.object({
  displayName: z.string().min(2, 'Enter the business name').max(120),
  slug: z.string().regex(SLUG_PATTERN, 'The web name may use lower-case letters, numbers and hyphens (3 to 63)'),
  industryKey: z.string().regex(/^[a-z][a-z0-9_]*$/, 'Choose the industry'),
  ownerEmail: z.email('Enter the owner’s email address').max(254),
  contactEmail: z.email('Enter a valid contact email').max(254).nullable(),
  contactPhone: z.string().max(40).nullable(),
  whatsappNumber: z.string().max(40).nullable(),
  city: z.string().max(80).nullable(),
  stateRegion: z.string().max(80).nullable(),
});

const design = z.object({ themeKey: z.string().regex(/^[a-z0-9-]+$/), paletteKey: z.string().regex(/^[a-z0-9-]+$/) });

function readBusiness(formData: FormData) {
  const displayName = text(formData.get('displayName'), 120);
  return businessDetails.safeParse({
    displayName,
    slug: text(formData.get('slug'), 63).toLowerCase() || slugFromName(displayName),
    industryKey: text(formData.get('industryKey'), 48),
    ownerEmail: text(formData.get('ownerEmail'), 254).toLowerCase(),
    contactEmail: optional(formData.get('contactEmail'), 254),
    contactPhone: optional(formData.get('contactPhone'), 40),
    whatsappNumber: optional(formData.get('whatsappNumber'), 40),
    city: optional(formData.get('city'), 80),
    stateRegion: optional(formData.get('stateRegion'), 80),
  });
}

function readDesign(formData: FormData) {
  const [themeKey, paletteKey] = text(formData.get('design'), 120).split(':');
  return design.safeParse({ themeKey, paletteKey });
}

/** Asks Supabase Auth to send the invitation, when configured, and records the outcome. */
async function deliver(session: Session, invitationId: string, email: string): Promise<string> {
  if (!invitationEmailConfigured()) return 'The invitation is recorded but not sent: invitation email is not configured yet.';
  const result = await sendOwnerInvitation(email);
  await runAs(actorFor(session), (tx) => recordInvitationDelivery(tx, invitationId, result.outcome, result.detail));
  if (result.outcome === 'sent') return `Invitation sent to ${email}.`;
  if (result.outcome === 'existing_account') return `${email} already has an account; the business is connected when they next sign in.`;
  return `The invitation is recorded but the email was not sent: ${result.detail ?? 'unknown reason'}`;
}

/** Provisions the project's business, starter website and owner invitation. Returns a status message. */
async function provisionAll(
  session: Session,
  projectId: string,
  business: ProvisionBusinessInput,
  chosen: { themeKey: string; paletteKey: string },
): Promise<{ ok: boolean; message: string }> {
  const businessId = await runAs(actorFor(session), (tx) => provisionBusiness(tx, business));
  const messages = ['Business provisioned.'];
  let ok = true;
  try {
    await runAs({ kind: 'service' }, (tx) =>
      createStarterWebsite(tx, { businessId, requestedBy: session.userId, themeKey: chosen.themeKey, paletteKey: chosen.paletteKey }),
    );
    messages.push('Starter website created.');
  } catch (error) {
    ok = false;
    messages.push(`Starter website not created: ${explain(error)}`);
  }
  const [invitation] = await runAs(actorFor(session), (tx) => listInvitations(tx, businessId));
  if (invitation) messages.push(await deliver(session, invitation.id, invitation.email));
  return { ok, message: messages.join(' ') };
}

export async function createProjectAction(formData: FormData): Promise<void> {
  const session = await staff();
  const industry = text(formData.get('industryKey'), 48);
  const back = `/projects/new${industry ? `?industry=${encodeURIComponent(industry)}` : ''}`;
  const templateKey = text(formData.get('templateKey'), 48);
  if (!['launch_package', 'custom_website'].includes(templateKey)) go(back, 'error', 'Choose the type of project.');
  const provisionNow = formData.get('provisionNow') === 'on';

  const business = readBusiness(formData);
  if (!business.success) go(back, 'error', business.error.issues[0]?.message ?? 'Check the business details.');
  const chosen = readDesign(formData);
  if (provisionNow && !chosen.success) go(back, 'error', 'Choose a theme and palette for the starter website.');
  const title = text(formData.get('title'), 160) || `${business.data.displayName} website`;

  let projectId: string;
  try {
    projectId = await runAs(actorFor(session), (tx) =>
      createProject(tx, {
        templateKey,
        title,
        ownerUserId: session.userId,
        prospectName: business.data.displayName,
        prospectEmail: business.data.ownerEmail,
        prospectPhone: business.data.contactPhone,
      }),
    );
  } catch (error) {
    go(back, 'error', explain(error));
  }

  const detail = `/projects/${projectId}`;
  if (!provisionNow || !chosen.success) go(detail, 'notice', 'Project created. Provision the business when you are ready.');
  let result: { ok: boolean; message: string };
  try {
    result = await provisionAll(session, projectId, { projectId, ...business.data }, chosen.data);
  } catch (error) {
    go(detail, 'error', `Project created, but provisioning did not finish: ${explain(error)}`);
  }
  go(detail, result.ok ? 'notice' : 'error', result.message);
}

export async function provisionProjectAction(formData: FormData): Promise<void> {
  const session = await staff();
  const projectId = text(formData.get('projectId'), 64);
  const detail = `/projects/${projectId}`;
  const business = readBusiness(formData);
  if (!business.success) go(detail, 'error', business.error.issues[0]?.message ?? 'Check the business details.');
  const chosen = readDesign(formData);
  if (!chosen.success) go(detail, 'error', 'Choose a theme and palette for the starter website.');
  let result: { ok: boolean; message: string };
  try {
    result = await provisionAll(session, projectId, { projectId, ...business.data }, chosen.data);
  } catch (error) {
    go(detail, 'error', explain(error));
  }
  go(detail, result.ok ? 'notice' : 'error', result.message);
}

export async function createStarterWebsiteAction(formData: FormData): Promise<void> {
  const session = await staff();
  const projectId = text(formData.get('projectId'), 64);
  const detail = `/projects/${projectId}`;
  const chosen = readDesign(formData);
  if (!chosen.success) go(detail, 'error', 'Choose a theme and palette.');
  try {
    const project = await runAs(actorFor(session), (tx) => getProject(tx, projectId));
    if (!project?.businessId) go(detail, 'error', 'Provision the business first.');
    const businessId = project.businessId;
    await runAs({ kind: 'service' }, (tx) =>
      createStarterWebsite(tx, { businessId, requestedBy: session.userId, ...chosen.data }),
    );
  } catch (error) {
    unstable_rethrow(error);
    go(detail, 'error', explain(error));
  }
  go(detail, 'notice', 'Starter website created.');
}

export async function sendInvitationAction(formData: FormData): Promise<void> {
  const session = await staff();
  const projectId = text(formData.get('projectId'), 64);
  const businessId = text(formData.get('businessId'), 64);
  const detail = `/projects/${projectId}`;
  let message: string;
  try {
    const invitations = await runAs(actorFor(session), (tx) => listInvitations(tx, businessId));
    const open = invitations.find((i) => i.status === 'recorded' || i.status === 'sent');
    if (!open) go(detail, 'error', 'There is no open invitation to send.');
    message = await deliver(session, open.id, open.email);
  } catch (error) {
    unstable_rethrow(error);
    go(detail, 'error', explain(error));
  }
  go(detail, 'notice', message);
}

export async function reissueInvitationAction(formData: FormData): Promise<void> {
  const session = await staff();
  const projectId = text(formData.get('projectId'), 64);
  const businessId = text(formData.get('businessId'), 64);
  const detail = `/projects/${projectId}`;
  const email = z.email().max(254).safeParse(text(formData.get('email'), 254).toLowerCase());
  if (!email.success) go(detail, 'error', 'Enter a valid email address.');
  const reason = text(formData.get('reason'), 300);
  let message: string;
  try {
    const invitationId = await runAs(actorFor(session), (tx) => reissueOwnerInvitation(tx, businessId, email.data, reason));
    message = `New invitation recorded for ${email.data}. ${await deliver(session, invitationId, email.data)}`;
  } catch (error) {
    go(detail, 'error', explain(error));
  }
  go(detail, 'notice', message);
}


'use server';

import { redirect } from 'next/navigation';
import { createDraftWebsite, WebsiteError } from '@eds/domain-content';
import { applyThemeSwitch, saveCustomisation } from '@eds/domain-themes';
import { createLogger } from '@eds/observability';
import { runAs } from './db.server.ts';
import { draftPreviewUrl } from './preview.server.ts';
import { requireUser } from './session.server.ts';
import { requireEditableBusiness } from './website-context.server.ts';

// Website Manager actions. Each one checks who is asking before it acts: the signed-in user must
// belong to the business with edit rights, and the domain service checks that again against the
// database. A success message from the browser never decides anything; only the database does.

const log = createLogger({ service: 'web.website' });

const text = (value: FormDataEntryValue | null, max = 200): string => (typeof value === 'string' ? value.slice(0, max) : '');

function back(path: string, businessId: string, kind: 'notice' | 'error', message: string): never {
  const query = new URLSearchParams({ business: businessId, [kind]: message.slice(0, 300) });
  redirect(`${path}?${query.toString()}`);
}

async function editable(formData: FormData, path: string) {
  const { session, identity } = await requireUser();
  const businessId = text(formData.get('businessId'), 64);
  const membership = requireEditableBusiness(identity, businessId);
  if (!membership) {
    // Not a member, or a viewer: say the same thing either way.
    redirect(`${path}?error=${encodeURIComponent('You do not have permission to change this website.')}`);
  }
  return { userId: session.userId, businessId: membership.businessId };
}

async function perform<T>(path: string, businessId: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof WebsiteError) back(path, businessId, 'error', error.message);
    log.error('website action failed', { error: error instanceof Error ? error.message : String(error) });
    back(path, businessId, 'error', 'Something went wrong. Please try again.');
  }
}

export async function createWebsiteAction(formData: FormData): Promise<void> {
  const { userId, businessId } = await editable(formData, '/website');
  await perform('/website', businessId, () =>
    runAs({ kind: 'service' }, (tx) => createDraftWebsite(tx, { businessId, requestedBy: userId })),
  );
  back('/website', businessId, 'notice', 'Your draft website has been created from your industry starter. Nothing is public yet.');
}

export async function applyThemeAction(formData: FormData): Promise<void> {
  const { userId, businessId } = await editable(formData, '/website/themes');
  const themeKey = text(formData.get('themeKey'), 64);
  await perform('/website/themes', businessId, () =>
    runAs({ kind: 'service' }, (tx) => applyThemeSwitch(tx, { businessId, themeKey, requestedBy: userId })),
  );
  back('/website/themes', businessId, 'notice', 'Your theme has been changed. Your content was not touched.');
}

export async function saveCustomisationAction(formData: FormData): Promise<void> {
  const { userId, businessId } = await editable(formData, '/website/customise');
  const optional = (name: string, max = 48) => text(formData.get(name), max) || undefined;
  const primary = optional('primary', 7);
  const accent = optional('accent', 7);
  const settings = {
    paletteKey: optional('paletteKey'),
    fontPairingKey: optional('fontPairingKey'),
    headerStyle: optional('headerStyle'),
    density: optional('density'),
    buttonShape: optional('buttonShape'),
    ...(formData.get('useCustomColours') === 'on' && primary
      ? { customColours: { primary, ...(accent ? { accent } : {}) } }
      : {}),
  };
  const result = await perform('/website/customise', businessId, () =>
    runAs({ kind: 'service' }, (tx) => saveCustomisation(tx, { businessId, requestedBy: userId, settings })),
  );
  if (!result.ok) {
    back('/website/customise', businessId, 'error', result.issues.map((i) => i.message).join(' '));
  }
  back('/website/customise', businessId, 'notice', 'Your design choices have been saved to your draft.');
}

/** Opens a short-lived link to the draft on the preview host. Any member may look at their own draft. */
export async function openDraftPreviewAction(formData: FormData): Promise<void> {
  const { identity } = await requireUser();
  const requested = text(formData.get('businessId'), 64);
  const membership = identity.memberships.find((m) => m.businessId === requested);
  if (!membership) redirect('/website');
  const url = draftPreviewUrl(membership.businessId);
  if (!url) back('/website', membership.businessId, 'error', 'Draft previews are not switched on in this environment yet.');
  redirect(url);
}

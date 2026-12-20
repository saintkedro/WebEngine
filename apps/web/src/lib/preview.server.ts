import 'server-only';
import { env, originFor } from './env.ts';
import { signPreviewToken } from './preview-token.ts';

/** Whether draft previews are switched on. They need a signing secret; nothing is faked without one. */
export function draftPreviewEnabled(): boolean {
  return Boolean(env().EDS_PREVIEW_SECRET);
}

export function previewSecret(): string | null {
  return env().EDS_PREVIEW_SECRET ?? null;
}

/** A fresh, short-lived link to a business's draft site on the preview host. Null when not configured. */
export function draftPreviewUrl(businessId: string): string | null {
  const secret = previewSecret();
  if (!secret) return null;
  return `${originFor(env().EDS_PREVIEW_HOST)}/${signPreviewToken(businessId, secret)}`;
}

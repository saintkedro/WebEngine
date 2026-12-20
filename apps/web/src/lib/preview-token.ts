import { createHmac, timingSafeEqual } from 'node:crypto';

// Signed, expiring links to a customer's draft website (ADR-0007, decision D-34). The link proves
// that a signed-in member asked for a preview of one business; it grants read access to that
// draft for a short time and nothing else. The secret exists only in the server environment.

export const PREVIEW_TTL_SECONDS = 30 * 60;
const VERSION = 1;
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Payload {
  v: number;
  /** Business id. */
  b: string;
  /** Expiry, seconds since the epoch. */
  e: number;
}

const encode = (value: Buffer | string) => Buffer.from(value).toString('base64url');

function sign(body: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(`eds-preview:${body}`).digest();
}

export function signPreviewToken(
  businessId: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  ttlSeconds: number = PREVIEW_TTL_SECONDS,
): string {
  if (secret.length < 32) throw new Error('The preview secret must be at least 32 characters');
  if (!GUID.test(businessId)) throw new Error('A preview token needs a business id');
  const payload: Payload = { v: VERSION, b: businessId, e: nowSeconds + ttlSeconds };
  const body = encode(JSON.stringify(payload));
  return `${body}.${encode(sign(body, secret))}`;
}

export type PreviewTokenResult =
  | { ok: true; businessId: string; expiresAt: number }
  | { ok: false; reason: 'malformed' | 'bad_signature' | 'expired' };

export function verifyPreviewToken(
  token: string,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): PreviewTokenResult {
  if (token.length > 400) return { ok: false, reason: 'malformed' };
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: 'malformed' };
  const [body, signature] = parts as [string, string];

  const expected = sign(body, secret);
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: 'bad_signature' };
  }

  let payload: Partial<Payload>;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<Payload>;
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (
    payload.v !== VERSION ||
    typeof payload.b !== 'string' ||
    !GUID.test(payload.b) ||
    typeof payload.e !== 'number' ||
    !Number.isFinite(payload.e)
  ) {
    return { ok: false, reason: 'malformed' };
  }
  if (payload.e <= nowSeconds) return { ok: false, reason: 'expired' };
  return { ok: true, businessId: payload.b, expiresAt: payload.e };
}

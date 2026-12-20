import { describe, expect, it } from 'vitest';
import { PREVIEW_TTL_SECONDS, signPreviewToken, verifyPreviewToken } from './preview-token.ts';

const SECRET = 'a-test-secret-that-is-at-least-thirty-two-chars';
const BUSINESS = '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
const NOW = 1_800_000_000;

describe('preview tokens', () => {
  it('round-trips a business id until it expires', () => {
    const token = signPreviewToken(BUSINESS, SECRET, NOW);
    expect(verifyPreviewToken(token, SECRET, NOW + 10)).toEqual({
      ok: true, businessId: BUSINESS, expiresAt: NOW + PREVIEW_TTL_SECONDS,
    });
    expect(verifyPreviewToken(token, SECRET, NOW + PREVIEW_TTL_SECONDS)).toEqual({ ok: false, reason: 'expired' });
  });

  it('rejects a token signed with another secret', () => {
    const token = signPreviewToken(BUSINESS, SECRET, NOW);
    expect(verifyPreviewToken(token, `${SECRET}-different`, NOW + 1)).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects a token whose payload was changed', () => {
    const token = signPreviewToken(BUSINESS, SECRET, NOW);
    const [, signature] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ v: 1, b: '00000000-0000-4000-8000-000000000001', e: NOW + 99_999 }),
    ).toString('base64url');
    expect(verifyPreviewToken(`${forged}.${signature}`, SECRET, NOW + 1)).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects garbage without throwing', () => {
    for (const bad of ['', 'abc', 'a.b.c', '.', 'a.', '.b', 'x'.repeat(500), '%%%.%%%']) {
      expect(verifyPreviewToken(bad, SECRET, NOW).ok).toBe(false);
    }
  });

  it('refuses to sign with a weak secret or a bad business id', () => {
    expect(() => signPreviewToken(BUSINESS, 'short', NOW)).toThrow();
    expect(() => signPreviewToken('not-a-guid', SECRET, NOW)).toThrow();
  });
});

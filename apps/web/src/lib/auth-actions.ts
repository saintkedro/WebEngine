'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { acceptMyInvitations } from '@eds/domain-identity';
import { createLogger } from '@eds/observability';
import { runAs } from './db.server.ts';
import { createSupabaseServerClient } from './supabase.server.ts';

export interface FormState {
  error?: string;
  message?: string;
}

const log = createLogger({ service: 'web.auth' });

const credentials = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

const newPassword = z
  .object({
    password: z.string().min(10, 'Use at least 10 characters').max(200),
    confirm: z.string().max(200),
  })
  .refine((v) => v.password === v.confirm, { message: 'The two passwords do not match' });

const NOT_CONFIGURED: FormState = { error: 'Sign-in is not available in this environment yet.' };

async function surface(): Promise<string | null> {
  return (await headers()).get('x-eds-surface');
}

async function requestId(): Promise<string | undefined> {
  return (await headers()).get('x-request-id') ?? undefined;
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const where = await surface();
  if (where !== 'app' && where !== 'admin') return { error: 'Sign-in is not available here.' };

  const parsed = credentials.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return { error: 'Enter your email address and password.' };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    log.warn('sign_in_failed', { request_id: await requestId(), surface: where, reason: error.code });
    return { error: 'The email address or password is incorrect.' };
  }
  // An invitation to an address that already had an account is accepted here.
  if (where === 'app' && data.user) {
    try {
      await runAs({ kind: 'user', userId: data.user.id, aal: 'aal1' }, acceptMyInvitations);
    } catch (acceptError) {
      log.error('invitation_accept_failed', {
        request_id: await requestId(),
        error: acceptError instanceof Error ? acceptError.message : String(acceptError),
      });
    }
  }
  redirect('/');
}

/** Sets the password of the signed-in user: invited owners choose one after following their link. */
export async function setPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if ((await surface()) !== 'app') return { error: 'Not available here.' };
  const parsed = newPassword.safeParse({ password: formData.get('password'), confirm: formData.get('confirm') });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check your password and try again.' };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect('/sign-in');

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    log.warn('set_password_failed', { request_id: await requestId(), reason: error.code });
    return { error: 'We could not save that password. Try a different one.' };
  }
  redirect('/?welcome=1');
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect('/sign-in');
}

export interface EnrollmentState extends FormState {
  factorId?: string;
  qrCode?: string;
  secret?: string;
}

/** Starts TOTP enrolment for the signed-in staff member (admin host only). */
export async function startTotpEnrollmentAction(): Promise<EnrollmentState> {
  if ((await surface()) !== 'admin') return { error: 'Not available here.' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect('/sign-in');

  // Remove abandoned, unverified factors so enrolment can be restarted cleanly.
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === 'totp' && factor.status === 'unverified') {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `EDS Admin ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data) return { error: 'Could not start authenticator setup. Please try again.' };
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

const verification = z.object({
  factorId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app'),
});

/** Verifies a TOTP code and upgrades the session to aal2. */
export async function verifyTotpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if ((await surface()) !== 'admin') return { error: 'Not available here.' };
  const parsed = verification.safeParse({ factorId: formData.get('factorId'), code: formData.get('code') });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid code.' };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOT_CONFIGURED;

  const { error } = await supabase.auth.mfa.challengeAndVerify(parsed.data);
  if (error) {
    log.warn('mfa_verify_failed', { request_id: await requestId(), reason: error.code });
    return { error: 'That code did not work. Check the time on your device and try again.' };
  }
  redirect('/');
}

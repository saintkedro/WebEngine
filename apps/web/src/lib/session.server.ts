import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { ActorContext } from '@eds/db';
import { loadIdentity, staffCan, type Identity, type StaffCapability } from '@eds/domain-identity';
import { runAs } from './db.server.ts';
import { createSupabaseServerClient } from './supabase.server.ts';

export interface Session {
  userId: string;
  email: string | null;
  aal: 'aal1' | 'aal2';
}

/** The verified session for this request, or null. Claims come from a verified JWT. */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return {
    userId: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : null,
    aal: claims.aal === 'aal2' ? 'aal2' : 'aal1',
  };
});

export function actorFor(session: Session): ActorContext {
  return { kind: 'user', userId: session.userId, aal: session.aal };
}

export const getIdentity = cache(async (): Promise<{ session: Session; identity: Identity } | null> => {
  const session = await getSession();
  if (!session) return null;
  const identity = await runAs(actorFor(session), (tx) => loadIdentity(tx, session.userId));
  return { session, identity };
});

/** Customer surfaces: any signed-in user. */
export async function requireUser(): Promise<{ session: Session; identity: Identity }> {
  const current = await getIdentity();
  if (!current) redirect('/sign-in');
  return current;
}

export type StaffAccess =
  | { status: 'ok'; session: Session; identity: Identity }
  | { status: 'not_staff'; session: Session; identity: Identity };

/**
 * Admin surfaces: active staff with an MFA-verified session and the capability.
 * Staff who still need MFA are sent to the MFA step; everyone else is refused.
 */
export async function requireStaff(capability: StaffCapability = 'admin.access'): Promise<StaffAccess> {
  const current = await getIdentity();
  if (!current) redirect('/sign-in');
  const { identity } = current;
  if (identity.isStaffAccount && identity.mfaRequired && current.session.aal !== 'aal2') {
    redirect('/mfa');
  }
  if (!staffCan(identity.staffRole, capability)) {
    return { status: 'not_staff', ...current };
  }
  return { status: 'ok', ...current };
}

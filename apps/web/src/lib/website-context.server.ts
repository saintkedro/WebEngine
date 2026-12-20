import 'server-only';
import type { Identity } from '@eds/domain-identity';
import { memberCan } from '@eds/domain-identity';

type Membership = Identity['memberships'][number];

/**
 * The business a Website Manager page is about. The requested id is only honoured when the
 * signed-in user is a member of it; otherwise the first business they belong to is used.
 */
export function resolveBusiness(identity: Identity, requested?: string | null): Membership | null {
  const mine = identity.memberships;
  return mine.find((m) => m.businessId === requested) ?? mine[0] ?? null;
}

export const canEditWebsite = (membership: Membership): boolean => memberCan(membership.role, 'content.edit');

/** Membership the user must hold to change a website, from a submitted business id. */
export function requireEditableBusiness(identity: Identity, businessId: unknown): Membership | null {
  if (typeof businessId !== 'string') return null;
  const membership = identity.memberships.find((m) => m.businessId === businessId);
  return membership && canEditWebsite(membership) ? membership : null;
}

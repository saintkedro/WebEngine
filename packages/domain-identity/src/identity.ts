import type { Sql } from '@eds/db';
import {
  memberCan,
  staffCan,
  type BusinessCapability,
  type MembershipRole,
  type StaffCapability,
  type StaffRole,
} from './roles.ts';

export interface BusinessMembership {
  businessId: string;
  slug: string;
  displayName: string;
  role: MembershipRole;
}

export interface Identity {
  userId: string;
  /** Effective staff role for this session; null for customers and for staff without MFA. */
  staffRole: StaffRole | null;
  /** The staff profile exists, whether or not this session can use it yet. */
  isStaffAccount: boolean;
  mfaRequired: boolean;
  memberships: BusinessMembership[];
}

export class AccessDeniedError extends Error {
  override name = 'AccessDeniedError';
}

/**
 * Loads the signed-in user's identity. Must run inside withActor for that user so
 * the answers come from the same RLS-protected functions the policies use.
 */
export async function loadIdentity(tx: Sql, userId: string): Promise<Identity> {
  const { rows: staff } = await tx.query<{
    staff_role: StaffRole | null;
    profile_role: StaffRole | null;
    mfa_required: boolean | null;
  }>(
    `select private.staff_role() as staff_role, s.role as profile_role, s.mfa_required
       from (select 1) one
       left join public.staff_profiles s on s.user_id = $1 and s.active`,
    [userId],
  );
  const { rows: memberships } = await tx.query<{
    business_id: string;
    slug: string;
    display_name: string;
    role: MembershipRole;
  }>(
    `select m.business_id, b.slug::text as slug, b.display_name, m.role
       from public.business_memberships m
       join public.businesses b on b.id = m.business_id
      where m.user_id = $1 and m.accepted_at is not null
      order by b.display_name`,
    [userId],
  );

  const s = staff[0];
  return {
    userId,
    staffRole: s?.staff_role ?? null,
    isStaffAccount: s?.profile_role != null,
    mfaRequired: s?.mfa_required ?? false,
    memberships: memberships.map((m) => ({
      businessId: m.business_id,
      slug: m.slug,
      displayName: m.display_name,
      role: m.role,
    })),
  };
}

/**
 * Accepts the open invitations addressed to the signed-in user's confirmed email address and
 * returns how many were accepted. Runs inside withActor for that user; the database matches the
 * address from auth.users, never from anything the caller sends.
 */
export async function acceptMyInvitations(tx: Sql): Promise<number> {
  const { rows } = await tx.query<{ accepted: number }>('select private.accept_my_invitations() as accepted');
  return Number(rows[0]?.accepted ?? 0);
}

export function requireStaff(identity: Identity, capability: StaffCapability): StaffRole {
  if (!staffCan(identity.staffRole, capability)) {
    throw new AccessDeniedError(`Staff capability required: ${capability}`);
  }
  return identity.staffRole!;
}

export function requireBusinessAccess(
  identity: Identity,
  businessId: string,
  capability: BusinessCapability,
): BusinessMembership {
  const membership = identity.memberships.find((m) => m.businessId === businessId);
  if (!membership || !memberCan(membership.role, capability)) {
    throw new AccessDeniedError(`Business capability required: ${capability}`);
  }
  return membership;
}

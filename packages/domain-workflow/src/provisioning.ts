import type { Sql } from '@eds/db';

// Provisioning service (ADR-0009 decision 8, D-56). Staff create the client's business from a
// project and record the owner invitation; the database checks the caller and audits every step
// (migration 0011). The starter website is created by @eds/domain-content, and the invitation
// email is sent by the web app through Supabase Auth, which then records the outcome here.

export interface ProvisionBusinessInput {
  projectId: string;
  displayName: string;
  slug: string;
  industryKey: string;
  ownerEmail: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  whatsappNumber?: string | null;
  city?: string | null;
  stateRegion?: string | null;
}

/** Creates the business, links it to the project and records the owner invitation. Returns the business id. */
export async function provisionBusiness(tx: Sql, input: ProvisionBusinessInput): Promise<string> {
  const { rows } = await tx.query<{ id: string }>(
    'select private.provision_business($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) as id',
    [
      input.projectId, input.displayName, input.slug, input.industryKey, input.ownerEmail,
      input.contactEmail ?? null, input.contactPhone ?? null, input.whatsappNumber ?? null,
      input.city ?? null, input.stateRegion ?? null,
    ],
  );
  return rows[0]!.id;
}

/** Replaces the open owner invitation, for example after a typo in the address. Returns the new invitation id. */
export async function reissueOwnerInvitation(tx: Sql, businessId: string, email: string, reason: string): Promise<string> {
  const { rows } = await tx.query<{ id: string }>('select private.reissue_owner_invitation($1, $2, $3) as id', [
    businessId, email, reason,
  ]);
  return rows[0]!.id;
}

/**
 * What happened when the invitation email was requested. 'existing_account' means the address
 * already has an account, so the business is connected at that person's next sign-in.
 */
export type DeliveryOutcome = 'sent' | 'existing_account' | 'failed';

export async function recordInvitationDelivery(
  tx: Sql,
  invitationId: string,
  outcome: DeliveryOutcome,
  detail?: string,
): Promise<void> {
  await tx.query('select private.record_invitation_delivery($1, $2, $3)', [invitationId, outcome, detail ?? null]);
}

export type InvitationState = 'recorded' | 'sent' | 'accepted' | 'revoked' | 'expired';

export interface InvitationRow {
  id: string;
  businessId: string;
  projectId: string | null;
  email: string;
  status: Exclude<InvitationState, 'expired'>;
  sendCount: number;
  lastSentAt: Date | null;
  lastDeliveryOutcome: DeliveryOutcome | null;
  lastDeliveryDetail: string | null;
  expiresAt: Date;
  acceptedAt: Date | null;
  createdAt: Date;
}

/** The state to show staff: an open invitation past its expiry is expired. */
export function invitationState(row: Pick<InvitationRow, 'status' | 'expiresAt'>, now = new Date()): InvitationState {
  if ((row.status === 'recorded' || row.status === 'sent') && row.expiresAt.getTime() <= now.getTime()) return 'expired';
  return row.status;
}

/** Staff view of a business's invitations, newest first. */
export async function listInvitations(tx: Sql, businessId: string): Promise<InvitationRow[]> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select id, business_id, project_id, email::text as email, status, send_count, last_sent_at,
            last_delivery_outcome, last_delivery_detail, expires_at, accepted_at, created_at
       from public.business_invitations where business_id = $1 order by created_at desc`,
    [businessId],
  );
  return rows.map((r) => ({
    id: r.id as string,
    businessId: r.business_id as string,
    projectId: (r.project_id as string | null) ?? null,
    email: r.email as string,
    status: r.status as InvitationRow['status'],
    sendCount: Number(r.send_count),
    lastSentAt: (r.last_sent_at as Date | null) ?? null,
    lastDeliveryOutcome: (r.last_delivery_outcome as DeliveryOutcome | null) ?? null,
    lastDeliveryDetail: (r.last_delivery_detail as string | null) ?? null,
    expiresAt: new Date(r.expires_at as Date),
    acceptedAt: (r.accepted_at as Date | null) ?? null,
    createdAt: r.created_at as Date,
  }));
}

/** A URL-safe business slug from a display name: lower case, hyphens, 3 to 63 characters. */
export function slugFromName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
    .replace(/-+$/g, '');
  return slug.length >= 3 ? slug : '';
}

export const SLUG_PATTERN = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$/;

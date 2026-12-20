import type { Sql } from '@eds/db';

// Feature access is decided only by entitlement records, which are created only
// from paid orders (or audited admin grants). Never from a client-side flag or a
// frontend payment success message.

export type EffectiveEntitlement =
  | { feature: string; kind: 'boolean'; enabled: boolean }
  | { feature: string; kind: 'limit' | 'quantity'; quantity: number };

export class EntitlementError extends Error {
  override name = 'EntitlementError';
  readonly code: 'not_entitled' | 'limit_reached';
  readonly feature: string;

  constructor(code: 'not_entitled' | 'limit_reached', feature: string, message: string) {
    super(message);
    this.code = code;
    this.feature = feature;
  }
}

/** Effective value of a feature for a business. Members, staff and the service role only. */
export async function getEffectiveEntitlement(
  tx: Sql,
  businessId: string,
  featureKey: string,
): Promise<EffectiveEntitlement> {
  const { rows } = await tx.query<{ value: EffectiveEntitlement }>(
    'select private.effective_entitlement($1, $2) as value',
    [businessId, featureKey],
  );
  return rows[0]!.value;
}

/** Throws unless a boolean feature is enabled for the business. */
export async function requireFeature(tx: Sql, businessId: string, featureKey: string): Promise<void> {
  const value = await getEffectiveEntitlement(tx, businessId, featureKey);
  if (value.kind !== 'boolean') {
    throw new Error(`Feature ${featureKey} is a ${value.kind}, not a boolean feature`);
  }
  if (!value.enabled) {
    throw new EntitlementError('not_entitled', featureKey, `This business does not have ${featureKey}`);
  }
}

/** Throws unless currentUsage + increment fits within the business's limit for a feature. */
export async function requireCapacity(
  tx: Sql,
  businessId: string,
  featureKey: string,
  currentUsage: number,
  increment = 1,
): Promise<void> {
  const value = await getEffectiveEntitlement(tx, businessId, featureKey);
  if (value.kind === 'boolean') {
    throw new Error(`Feature ${featureKey} is a boolean feature, not a limit`);
  }
  if (currentUsage + increment > value.quantity) {
    throw new EntitlementError(
      'limit_reached',
      featureKey,
      `Limit for ${featureKey} is ${value.quantity}; ${currentUsage} already used`,
    );
  }
}

/**
 * Activates the features recorded on a paid order line. Idempotent. Service role
 * only: call it after the backend has verified payment with the gateway.
 */
export async function grantEntitlementsForLineItem(tx: Sql, lineItemId: string): Promise<number> {
  const { rows } = await tx.query<{ granted: number }>(
    'select private.grant_entitlements_for_line_item($1) as granted',
    [lineItemId],
  );
  return rows[0]!.granted;
}

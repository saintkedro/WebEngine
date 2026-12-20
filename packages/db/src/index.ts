export interface QueryResult<Row> {
  rows: Row[];
}

/** A connection or transaction that can run parameterised SQL ($1, $2, ...). */
export interface Sql {
  query<Row = Record<string, unknown>>(text: string, params?: unknown[]): Promise<QueryResult<Row>>;
}

export interface Db extends Sql {
  transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/**
 * Who a database operation runs as. Every request-scoped query runs inside
 * withActor so that Row Level Security sees the real caller.
 *
 * - anonymous: public visitor (Postgres role `anon`)
 * - user: signed-in customer or staff member (role `authenticated`, auth.uid() = userId).
 *   `aal` must come from verified JWT claims; staff privileges require 'aal2'.
 * - service: trusted server code after its own authorisation checks (role `service_role`,
 *   bypasses RLS). Never use for work that a user context could do.
 */
export type AssuranceLevel = 'aal1' | 'aal2';

export type ActorContext =
  | { kind: 'anonymous' }
  | { kind: 'user'; userId: string; aal?: AssuranceLevel }
  | { kind: 'service' };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function claimsFor(actor: ActorContext): { role: string; claims: Record<string, string> } {
  switch (actor.kind) {
    case 'anonymous':
      return { role: 'anon', claims: { role: 'anon' } };
    case 'user':
      if (!UUID_PATTERN.test(actor.userId)) {
        throw new Error('ActorContext.userId must be a UUID');
      }
      return {
        role: 'authenticated',
        claims: { role: 'authenticated', sub: actor.userId, aal: actor.aal ?? 'aal1' },
      };
    case 'service':
      return { role: 'service_role', claims: { role: 'service_role' } };
  }
}

/**
 * Runs fn in a transaction with the Postgres role and JWT claims of the actor,
 * mirroring how Supabase's Data API executes requests. Settings are
 * transaction-local, so pooled connections never leak identity between requests.
 */
export async function withActor<T>(
  db: Db,
  actor: ActorContext,
  fn: (tx: Sql) => Promise<T>,
): Promise<T> {
  const { role, claims } = claimsFor(actor);
  return db.transaction(async (tx) => {
    await tx.query(
      `select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)`,
      [role, JSON.stringify(claims)],
    );
    return fn(tx);
  });
}

/** Reads an integer amount in minor units (bigint columns arrive as string, bigint or number). */
export function toMinor(value: unknown): number {
  const n = typeof value === 'bigint' ? Number(value) : typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isSafeInteger(n)) {
    throw new Error(`Expected an integer amount in minor units, received ${String(value)}`);
  }
  return n;
}

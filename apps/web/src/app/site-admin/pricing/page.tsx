import type { Metadata } from 'next';
import { Badge, Card, Container, Stack, type Tone } from '@eds/ui';
import { toMinor } from '@eds/db';
import { formatMoney, money, type PriceStatus } from '@eds/domain-pricing';
import { AccessDenied } from '@/components/AccessDenied';
import { runAs } from '@/lib/db.server';
import { actorFor, requireStaff } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Pricing' };

interface Row {
  sku: string;
  name: string;
  product_status: string;
  currency: string | null;
  amount_minor: unknown;
  billing_interval: string | null;
  version: number | null;
  status: PriceStatus | null;
  effective_from: Date | null;
  effective_to: Date | null;
  is_promotional: boolean | null;
}

const STATUS_TONE: Record<PriceStatus, Tone> = {
  draft: 'neutral',
  pending_approval: 'warning',
  approved: 'info',
  published: 'success',
  superseded: 'neutral',
  archived: 'neutral',
};

const formatDate = (d: Date | null) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export default async function PricingPage() {
  const access = await requireStaff('catalogue.manage');
  if (access.status !== 'ok') {
    return <AccessDenied reason="Pricing is available to EDS administrators only." />;
  }

  // Read as the signed-in staff member: RLS decides what is visible.
  const rows = await runAs(actorFor(access.session), async (tx) =>
    (
      await tx.query<Row>(
        `select p.sku, p.name, p.status as product_status, pr.currency, pr.amount_minor,
                pr.billing_interval, pr.version, pr.status, pr.effective_from, pr.effective_to,
                pr.is_promotional
           from public.commercial_products p
           left join public.price_records pr on pr.product_id = p.id
          order by p.category, p.sku, pr.currency, pr.billing_interval, pr.version desc`,
      )
    ).rows,
  );

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <h1>Pricing and commercial settings</h1>
          <p className={styles.muted}>
            Read-only in this release. Price changes go through draft, approval by a super administrator, and
            publication; published versions are never edited.
          </p>
          <Card>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Interval</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Effective</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.sku}-${r.currency}-${r.billing_interval}-${r.version}`}>
                    <td>
                      <strong>{r.name}</strong>
                      <div className={styles.muted}>
                        {r.sku} · {r.product_status}
                      </div>
                    </td>
                    <td>
                      {r.currency && r.amount_minor != null
                        ? formatMoney(money(toMinor(r.amount_minor), r.currency))
                        : 'No price'}
                      {r.is_promotional && <Badge tone="success">Promotion</Badge>}
                    </td>
                    <td>{r.billing_interval ?? '—'}</td>
                    <td>{r.version ?? '—'}</td>
                    <td>{r.status ? <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge> : '—'}</td>
                    <td>
                      {formatDate(r.effective_from)} to {r.effective_to ? formatDate(r.effective_to) : 'open'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Stack>
      </Container>
    </main>
  );
}

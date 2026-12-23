import { connection } from 'next/server';
import { Alert, Badge, Card, Container, Stack } from '@eds/ui';
import { formatMoney, listPublicPrices, money, type PublicPrice } from '@eds/domain-pricing';
import { isDatabaseConfigured, runAs } from '@/lib/db.server';
import styles from '../surfaces.module.css';

async function loadCorePackages(): Promise<PublicPrice[] | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    // The public list already contains the advertised offer only (ADR-0009).
    return await runAs({ kind: 'anonymous' }, (tx) => listPublicPrices(tx, { currency: 'NGN' }));
  } catch {
    return null;
  }
}

export default async function MarketingHome() {
  await connection();
  const packages = await loadCorePackages();

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={6}>
          <header className={styles.hero}>
            <h1>Your business, online and ready to sell</h1>
            <p className={styles.lead}>
              EDS designs, builds and publishes a professional website for your business, then gives
              you a simple Website Manager to keep it up to date.
            </p>
          </header>

          {packages === null && (
            <Alert tone="warning" title="Pricing is temporarily unavailable">
              Please check back shortly or contact EDS for a quotation.
            </Alert>
          )}

          {packages?.map((p) => (
            <Card key={`${p.productId}-${p.billingInterval}`} title={p.name}>
              <Stack gap={3}>
                {p.description && <p>{p.description}</p>}
                <p className={styles.price}>
                  {formatMoney(money(p.amountMinor, p.currency))}
                  {p.isPromotional && <Badge tone="success">Offer</Badge>}
                </p>
                {p.priceValidUntil && (
                  <p className={styles.muted}>
                    Price valid until{' '}
                    {p.priceValidUntil.toLocaleDateString('en-NG', { dateStyle: 'long' })}
                  </p>
                )}
              </Stack>
            </Card>
          ))}
        </Stack>
      </Container>
    </main>
  );
}

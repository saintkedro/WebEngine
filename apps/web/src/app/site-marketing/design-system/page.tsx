import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Alert, Badge, Button, Card, Container, Field, Inline, Input, Stack } from '@eds/ui';
import { designSystemEnabled } from '@/lib/env';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Design system', robots: { index: false } };

const COLOURS = [
  'primary',
  'primary-subtle',
  'accent',
  'text',
  'text-muted',
  'bg-subtle',
  'border',
  'info',
  'success',
  'warning',
  'danger',
];

export default async function DesignSystemPage() {
  await connection();
  if (!designSystemEnabled()) notFound();

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={6}>
          <header className={styles.hero}>
            <h1>EDS design system</h1>
            <p className={styles.lead}>
              Tokens and primitives for EDS-owned surfaces. Tenant websites use their theme tokens
              instead.
            </p>
          </header>

          <Card title="Colour tokens">
            <div className={styles.swatches}>
              {COLOURS.map((name) => (
                <div key={name} className={styles.swatch}>
                  <div
                    className={styles.swatchColor}
                    style={{ background: `var(--eds-color-${name})` }}
                  />
                  <p className={styles.code}>--eds-color-{name}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Buttons">
            <Inline>
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button loading>Saving</Button>
              <Button disabled>Disabled</Button>
            </Inline>
          </Card>

          <Card title="Form fields">
            <Stack gap={4} className={styles.narrow}>
              <Field label="Business name" hint="As customers know it" required>
                {(control) => <Input {...control} name="demo-name" />}
              </Field>
              <Field label="Email address" error="Enter a valid email address">
                {(control) => (
                  <Input {...control} type="email" name="demo-email" defaultValue="not-an-email" />
                )}
              </Field>
            </Stack>
          </Card>

          <Card title="Badges">
            <Inline>
              <Badge>Draft</Badge>
              <Badge tone="info">In review</Badge>
              <Badge tone="success">Published</Badge>
              <Badge tone="warning">Expiring</Badge>
              <Badge tone="critical">Suspended</Badge>
            </Inline>
          </Card>

          <Card title="Alerts">
            <Stack gap={3}>
              <Alert tone="info" title="Information">
                Your website is being prepared.
              </Alert>
              <Alert tone="success" title="Success">
                Changes published.
              </Alert>
              <Alert tone="warning" title="Warning">
                Your hosting renews soon.
              </Alert>
              <Alert tone="critical" title="Problem">
                We could not verify your payment.
              </Alert>
            </Stack>
          </Card>
        </Stack>
      </Container>
    </main>
  );
}

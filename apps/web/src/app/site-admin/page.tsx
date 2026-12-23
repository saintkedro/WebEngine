import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, Container, Inline, Stack } from '@eds/ui';
import { STAFF_CAPABILITIES, staffCan, type StaffCapability } from '@eds/domain-identity';
import { AccessDenied } from '@/components/AccessDenied';
import { SignOutButton } from '@/components/SignOutButton';
import { requireStaff } from '@/lib/session.server';
import styles from '../surfaces.module.css';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function AdminDashboard() {
  const access = await requireStaff('admin.access');
  if (access.status !== 'ok') {
    return <AccessDenied reason="This area is for active EDS staff only." />;
  }
  const role = access.identity.staffRole;
  const capabilities = (Object.keys(STAFF_CAPABILITIES) as StaffCapability[]).filter((c) => staffCan(role, c));

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <Inline gap={4} style={{ justifyContent: 'space-between' }}>
            <div>
              <h1>EDS Admin</h1>
              <Inline gap={2}>
                <span className={styles.muted}>{access.session.email}</span>
                <Badge tone="info">{role}</Badge>
                <Badge tone="success">MFA verified</Badge>
              </Inline>
            </div>
            <SignOutButton />
          </Inline>

          {staffCan(role, 'production.manage') && (
            <Card title="Projects">
              <p>
                Create client projects, provision businesses and invite owners. <Link href="/projects">Open projects</Link>
              </p>
            </Card>
          )}

          {staffCan(role, 'catalogue.manage') && (
            <Card title="Pricing and commercial settings">
              <p>
                Review products and price versions. <Link href="/pricing">Open pricing</Link>
              </p>
            </Card>
          )}

          <Card title="Your permissions">
            <Inline gap={2}>
              {capabilities.map((c) => (
                <Badge key={c}>{c}</Badge>
              ))}
            </Inline>
          </Card>
        </Stack>
      </Container>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Badge, Card, Container, Inline, Stack } from '@eds/ui';
import { memberCan } from '@eds/domain-identity';
import { SignOutButton } from '@/components/SignOutButton';
import { requireUser } from '@/lib/session.server';
import styles from '../surfaces.module.css';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function ManagerDashboard() {
  const { session, identity } = await requireUser();

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <Inline gap={4} style={{ justifyContent: 'space-between' }}>
            <div>
              <h1>Welcome</h1>
              <p className={styles.muted}>Signed in as {session.email ?? 'your account'}</p>
            </div>
            <SignOutButton />
          </Inline>

          {identity.memberships.length === 0 ? (
            <Alert tone="info" title="No business yet">
              Your account is not linked to a business. Business onboarding opens in the next release; EDS will
              contact you to set up your website.
            </Alert>
          ) : (
            identity.memberships.map((m) => (
              <Card key={m.businessId} title={m.displayName}>
                <Stack gap={2}>
                  <Inline gap={2}>
                    <Badge tone="info">{m.role}</Badge>
                    <span className={styles.muted}>{m.slug}</span>
                  </Inline>
                  <p className={styles.muted}>
                    {memberCan(m.role, 'content.edit')
                      ? 'You can edit this business’s website content.'
                      : 'You have view-only access to this business.'}
                  </p>
                  <Link href={`/website?business=${m.businessId}`}>Website</Link>
                </Stack>
              </Card>
            ))
          )}
        </Stack>
      </Container>
    </main>
  );
}

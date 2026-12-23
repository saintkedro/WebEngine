import type { Metadata } from 'next';
import { Card, Container, Stack } from '@eds/ui';
import { SetPasswordForm } from '@/components/auth-forms';
import { requireUser } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Welcome' };

export default async function WelcomePage() {
  const { session, identity } = await requireUser();
  const business = identity.memberships[0];
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="Welcome to your EDS Website Manager">
          <Stack gap={4}>
            <p>
              {business
                ? `Your account for ${business.displayName} is ready.`
                : 'Your account is ready.'}{' '}
              Choose a password so you can sign in again as <strong>{session.email}</strong>.
            </p>
            <SetPasswordForm />
          </Stack>
        </Card>
      </Container>
    </main>
  );
}

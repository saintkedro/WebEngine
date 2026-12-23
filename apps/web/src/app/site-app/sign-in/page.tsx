import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Alert, Card, Container, Stack } from '@eds/ui';
import { SignInForm } from '@/components/auth-forms';
import { getSession } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Sign in' };

type SearchParams = { [name: string]: string | string[] | undefined };

export default async function SignInPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  if (await getSession()) redirect('/');
  const linkFailed = (await searchParams).error === 'link';
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="Sign in to your Website Manager">
          <Stack gap={4}>
            {linkFailed && (
              <Alert tone="warning" title="That link did not work">
                It may have expired or already been used. Ask your EDS contact to send a new invitation.
              </Alert>
            )}
            <SignInForm />
            <p className={styles.muted}>
              Accounts are created by EDS when we set up your business. If you were invited, use the link in your
              invitation email.
            </p>
          </Stack>
        </Card>
      </Container>
    </main>
  );
}

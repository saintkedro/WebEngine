import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, Container, Stack } from '@eds/ui';
import { SignInForm } from '@/components/auth-forms';
import { getSession } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage() {
  if (await getSession()) redirect('/');
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="Sign in to your Website Manager">
          <Stack gap={4}>
            <SignInForm />
            <p className={styles.muted}>
              New to EDS? <Link href="/sign-up">Create an account</Link>
            </p>
          </Stack>
        </Card>
      </Container>
    </main>
  );
}

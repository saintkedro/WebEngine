import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, Container, Stack } from '@eds/ui';
import { SignUpForm } from '@/components/auth-forms';
import { getSession } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Create account' };

export default async function SignUpPage() {
  if (await getSession()) redirect('/');
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="Create your EDS account">
          <Stack gap={4}>
            <SignUpForm />
            <p className={styles.muted}>
              Already have an account? <Link href="/sign-in">Sign in</Link>
            </p>
          </Stack>
        </Card>
      </Container>
    </main>
  );
}

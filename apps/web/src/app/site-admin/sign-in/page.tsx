import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, Container, Stack } from '@eds/ui';
import { SignInForm } from '@/components/auth-forms';
import { getSession } from '@/lib/session.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Staff sign in' };

export default async function AdminSignInPage() {
  if (await getSession()) redirect('/');
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="EDS staff sign in">
          <Stack gap={4}>
            <SignInForm />
            <p className={styles.muted}>Staff accounts are created by an EDS super administrator.</p>
          </Stack>
        </Card>
      </Container>
    </main>
  );
}

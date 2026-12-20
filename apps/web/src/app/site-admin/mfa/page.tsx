import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, Container } from '@eds/ui';
import { MfaPanel } from '@/components/auth-forms';
import { getSession } from '@/lib/session.server';
import { createSupabaseServerClient } from '@/lib/supabase.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Two-step verification' };

export default async function MfaPage() {
  const session = await getSession();
  if (!session) redirect('/sign-in');
  if (session.aal === 'aal2') redirect('/');

  const supabase = await createSupabaseServerClient();
  const { data } = (await supabase?.auth.mfa.listFactors()) ?? { data: null };
  const verified = data?.totp.find((factor) => factor.status === 'verified') ?? null;

  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Card title="Two-step verification">
          <MfaPanel verifiedFactorId={verified?.id ?? null} />
        </Card>
      </Container>
    </main>
  );
}

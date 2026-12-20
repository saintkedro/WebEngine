import { Alert, Container, Stack } from '@eds/ui';
import { SignOutButton } from './SignOutButton';
import styles from '@/app/surfaces.module.css';

export function AccessDenied({ reason }: { reason: string }) {
  return (
    <main className={styles.page}>
      <Container className={styles.narrow}>
        <Stack gap={4}>
          <Alert tone="critical" title="Access denied">
            {reason}
          </Alert>
          <SignOutButton />
        </Stack>
      </Container>
    </main>
  );
}

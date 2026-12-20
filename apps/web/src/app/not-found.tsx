import { Container } from '@eds/ui';
import styles from './surfaces.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <Container>
        <h1>Page not found</h1>
        <p className={styles.muted}>There is nothing at this address.</p>
      </Container>
    </main>
  );
}

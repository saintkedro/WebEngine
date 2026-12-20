import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import styles from '../surfaces.module.css';

export const metadata: Metadata = {
  title: { default: 'Website Manager', template: '%s | EDS Website Manager' },
  robots: { index: false },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>
          EDS Website Manager
        </Link>
      </header>
      {children}
    </>
  );
}

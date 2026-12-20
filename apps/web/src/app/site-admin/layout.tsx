import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from '../surfaces.module.css';

export const metadata: Metadata = {
  title: { default: 'EDS Admin', template: '%s | EDS Admin' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={styles.topbarAdmin}>
        <Link href="/" className={styles.brand}>
          EDS Admin
        </Link>
      </header>
      {children}
    </>
  );
}

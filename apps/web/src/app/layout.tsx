import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@eds/ui/tokens.css';

export const metadata: Metadata = {
  title: { default: 'Everyday Digital Services', template: '%s | EDS' },
  description: 'Professional business websites for Nigerian businesses, built and managed by EDS.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-NG">
      <body>{children}</body>
    </html>
  );
}

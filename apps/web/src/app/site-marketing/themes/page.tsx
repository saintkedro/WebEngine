import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Alert, Badge, Card, Container, Stack } from '@eds/ui';
import { industryLabel, loadCatalogue } from '@/lib/themes.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = {
  title: 'Website themes',
  description: 'Browse the website themes available for your industry and preview each one with example content.',
};

const TIER_LABEL = { essential: 'Included', premium: 'Premium', exclusive: 'Exclusive' } as const;

export default async function ThemeCatalogue() {
  await connection();
  const catalogue = await loadCatalogue();
  const industries = [...new Set(catalogue.themes.map((t) => t.industryKey))];

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={6}>
          <header className={styles.hero}>
            <h1>Website themes</h1>
            <p className={styles.lead}>
              Every theme is designed for a type of business, works on phones first and is checked for
              accessibility and speed. Preview any of them with example content.
            </p>
          </header>

          {catalogue.source === 'bundled' && (
            <Alert tone="warning" title="Development view">
              The database is not connected, so this lists every theme bundled with the app, not the published
              catalogue.
            </Alert>
          )}
          {catalogue.source === 'unavailable' && (
            <Alert tone="warning" title="Themes are temporarily unavailable">
              Please check back shortly or contact EDS.
            </Alert>
          )}

          {industries.map((industry) => (
            <section key={industry} aria-labelledby={`industry-${industry}`}>
              <Stack gap={3}>
                <h2 id={`industry-${industry}`}>{industryLabel(industry)}</h2>
                <div className={styles.themeGrid}>
                  {catalogue.themes
                    .filter((t) => t.industryKey === industry)
                    .map((theme) => {
                      const palette = theme.manifest.palettes[0]!;
                      return (
                        <Card key={theme.key} title={theme.name}>
                          <Stack gap={3}>
                            <ul className={styles.swatchRow} aria-label={`${palette.name} palette`}>
                              {(['background', 'surface', 'primary', 'accent', 'text'] as const).map((role) => (
                                <li key={role}>
                                  <span
                                    className={styles.swatchDot}
                                    style={{ background: palette.colours[role] }}
                                    role="img"
                                    aria-label={`${role} ${palette.colours[role]}`}
                                  />
                                </li>
                              ))}
                            </ul>
                            <p>{theme.description}</p>
                            <p className={styles.muted}>
                              <Badge tone={theme.tier === 'essential' ? 'success' : 'info'}>{TIER_LABEL[theme.tier]}</Badge>{' '}
                              {theme.manifest.palettes.length} colour palettes
                            </p>
                            <Link href={`/themes/${theme.key}`}>
                              Preview {theme.name}
                              <span className="eds-visually-hidden"> theme</span>
                            </Link>
                          </Stack>
                        </Card>
                      );
                    })}
                </div>
              </Stack>
            </section>
          ))}
        </Stack>
      </Container>
    </main>
  );
}

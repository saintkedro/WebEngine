import Link from 'next/link';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { BLUEPRINTS, isIndustryKey, sampleHeroMediaForIndustry } from '@eds/content-model';
import { Alert, Badge, Container, Stack } from '@eds/ui';
import { industryLabel, loadCatalogue } from '@/lib/themes.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = {
  title: 'Website themes',
  description:
    'Explore conversion-focused website themes designed for every launch industry, with live interactive previews.',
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
          <header className={styles.catalogueHero}>
            <p className={styles.catalogueEyebrow}>EDS Theme Showcase</p>
            <h1>Conversion-ready themes built for real businesses</h1>
            <p className={styles.lead}>
              Every theme pairs industry-specific sales funnels, instant enquiry and WhatsApp paths,
              mobile-first layouts, strict contrast accessibility and zero client-JavaScript speed.
            </p>
            {industries.length > 1 && (
              <nav className={styles.industryPills} aria-label="Jump to industry">
                {industries.map((industry) => (
                  <a key={industry} href={`#industry-${industry}`} className={styles.pillLink}>
                    {industryLabel(industry)}
                  </a>
                ))}
              </nav>
            )}
          </header>

          {catalogue.source === 'bundled' && (
            <Alert tone="warning" title="Development view">
              The database is not connected, so this lists every theme bundled with the app, not the
              published catalogue.
            </Alert>
          )}
          {catalogue.source === 'unavailable' && (
            <Alert tone="warning" title="Themes are temporarily unavailable">
              Please check back shortly or contact EDS.
            </Alert>
          )}

          {industries.map((industry) => {
            const heroMedia = isIndustryKey(industry) ? sampleHeroMediaForIndustry(industry) : null;
            const conversionGoal = isIndustryKey(industry)
              ? BLUEPRINTS[industry].primaryConversion
              : null;
            return (
              <section
                key={industry}
                id={`industry-${industry}`}
                className={styles.industrySection}
                aria-labelledby={`heading-${industry}`}
              >
                <Stack gap={4}>
                  <div className={styles.industryHeader}>
                    <div>
                      <h2 id={`heading-${industry}`}>{industryLabel(industry)}</h2>
                      {conversionGoal && (
                        <p className={styles.muted}>Primary funnel goal: {conversionGoal}</p>
                      )}
                    </div>
                  </div>
                  <div className={styles.themeGrid}>
                    {catalogue.themes
                      .filter((t) => t.industryKey === industry)
                      .map((theme) => {
                        const palette = theme.manifest.palettes[0]!;
                        const font = theme.manifest.fontPairings[0]!;
                        return (
                          <article key={theme.key} className={styles.themeCard}>
                            <Link
                              href={`/themes/${theme.key}/preview`}
                              className={styles.themeCardPreview}
                              style={{
                                background: palette.colours.surface,
                                borderBottomColor: palette.colours.border,
                              }}
                              aria-label={`Open full live preview of ${theme.name}`}
                            >
                              {heroMedia && (
                                // Pre-sized local sample photograph; no image optimiser is needed.
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={heroMedia.src}
                                  width={heroMedia.width}
                                  height={heroMedia.height}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className={styles.themeCardImg}
                                />
                              )}
                              <div
                                className={styles.themeCardOverlay}
                                style={{
                                  background: `linear-gradient(180deg, transparent 15%, ${palette.colours.background}eb 100%)`,
                                }}
                              >
                                <span
                                  className={styles.themeCardSampleTag}
                                  style={{
                                    background: palette.colours.primary,
                                    color: '#ffffff',
                                  }}
                                >
                                  Live preview →
                                </span>
                                <p
                                  className={styles.themeCardMockTitle}
                                  style={{
                                    color: palette.colours.text,
                                    fontFamily: font.heading,
                                  }}
                                >
                                  {theme.name}
                                </p>
                              </div>
                            </Link>

                            <div className={styles.themeCardBody}>
                              <div className={styles.themeCardTitleRow}>
                                <h3>{theme.name}</h3>
                                <Badge tone={theme.tier === 'essential' ? 'success' : 'info'}>
                                  {TIER_LABEL[theme.tier]}
                                </Badge>
                              </div>

                              <p className={styles.themeCardDesc}>{theme.description}</p>

                              <div className={styles.paletteSummary}>
                                {theme.manifest.palettes.map((p) => (
                                  <Link
                                    key={p.key}
                                    href={`/themes/${theme.key}/preview?palette=${encodeURIComponent(p.key)}`}
                                    className={styles.paletteChip}
                                    title={`Preview ${theme.name} in ${p.name} palette`}
                                  >
                                    <span className={styles.swatchMiniRow} aria-hidden="true">
                                      <span
                                        className={styles.swatchMini}
                                        style={{ background: p.colours.background }}
                                      />
                                      <span
                                        className={styles.swatchMini}
                                        style={{ background: p.colours.primary }}
                                      />
                                      <span
                                        className={styles.swatchMini}
                                        style={{ background: p.colours.accent }}
                                      />
                                    </span>
                                    <span>{p.name}</span>
                                  </Link>
                                ))}
                              </div>

                              <div className={styles.themeCardActions}>
                                <Link
                                  href={`/themes/${theme.key}/preview`}
                                  className={styles.primaryLinkBtn}
                                >
                                  Open live preview
                                </Link>
                                <Link
                                  href={`/themes/${theme.key}`}
                                  className={styles.secondaryLinkBtn}
                                >
                                  Inspector &amp; devices
                                </Link>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                </Stack>
              </section>
            );
          })}
        </Stack>
      </Container>
    </main>
  );
}

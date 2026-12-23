import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { BLUEPRINTS, isIndustryKey } from '@eds/content-model';
import { Badge, Container, Stack } from '@eds/ui';
import { industryLabel, loadCatalogueEntry } from '@/lib/themes.server';
import styles from '../../../surfaces.module.css';

const DEVICES = {
  desktop: { label: 'Desktop', width: '1200px' },
  tablet: { label: 'Tablet', width: '768px' },
  phone: { label: 'Phone', width: '390px' },
} as const;
type Device = keyof typeof DEVICES;

type Params = { key: string };
type SearchParams = { [name: string]: string | string[] | undefined };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { key } = await params;
  return { title: `${key.replaceAll('-', ' ')} theme`, robots: { index: true } };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ThemeDetail({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const { key } = await params;
  const query = await searchParams;
  const found = await loadCatalogueEntry(key);
  if (!found) notFound();
  const { entry } = found;
  const manifest = entry.manifest;

  const requestedDevice = first(query.device);
  const device: Device =
    requestedDevice && requestedDevice in DEVICES ? (requestedDevice as Device) : 'desktop';
  const requestedPalette = first(query.palette);
  const palette =
    manifest.palettes.find((p) => p.key === requestedPalette) ?? manifest.palettes[0]!;
  const requestedHeader = first(query.header);
  const headerStyle =
    manifest.customisation.headerStyles.find((h) => h === requestedHeader) ??
    manifest.customisation.defaultHeaderStyle;

  const pages = isIndustryKey(entry.industryKey)
    ? BLUEPRINTS[entry.industryKey].pages
    : [{ slug: '', title: 'Home', kind: 'standard' as const }];
  const requestedPage = first(query.page) ?? '';
  const activePage = pages.find((p) => p.slug === requestedPage) ?? pages[0]!;

  const link = (next: { device?: Device; palette?: string; header?: string; page?: string }) => {
    const search = new URLSearchParams({
      device: next.device ?? device,
      palette: next.palette ?? palette.key,
      header: next.header ?? headerStyle,
    });
    const pageSlug = next.page ?? activePage.slug;
    if (pageSlug) search.set('page', pageSlug);
    return `/themes/${entry.key}?${search.toString()}`;
  };

  const previewParams = new URLSearchParams({
    palette: palette.key,
    header: headerStyle,
  });
  const frameSrc = `/themes/${entry.key}/preview${activePage.slug ? `/${activePage.slug}` : ''}?${previewParams.toString()}`;

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <Link href="/themes">← All themes</Link>
          </nav>

          <header className={styles.inspectorHeader}>
            <div>
              <h1>{manifest.name}</h1>
              <p className={styles.lead}>{entry.description}</p>
              <p className={styles.muted} style={{ marginTop: '0.65rem' }}>
                <Badge tone={entry.tier === 'essential' ? 'success' : 'info'}>
                  {entry.tier === 'essential' ? 'Included' : entry.tier}
                </Badge>{' '}
                For {industryLabel(entry.industryKey)} · version {entry.version}
              </p>
            </div>
            <Link href={frameSrc} className={styles.primaryLinkBtn}>
              Open full-screen preview →
            </Link>
          </header>

          <section className={styles.inspectorToolbar} aria-label="Preview controls">
            <div className={styles.toolbarGroup}>
              <span className={styles.toolbarLabel}>Palette</span>
              <div className={styles.pillRow}>
                {manifest.palettes.map((p) => {
                  const active = p.key === palette.key;
                  return (
                    <Link
                      key={p.key}
                      href={link({ palette: p.key })}
                      className={active ? styles.pillActive : styles.pillLink}
                      aria-current={active ? 'true' : undefined}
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
                  );
                })}
              </div>
            </div>

            <div className={styles.toolbarGroup}>
              <span className={styles.toolbarLabel}>Page</span>
              <div className={styles.pillRow}>
                {pages.map((p) => {
                  const active = p.slug === activePage.slug;
                  return (
                    <Link
                      key={p.slug || 'home'}
                      href={link({ page: p.slug })}
                      className={active ? styles.pillActive : styles.pillLink}
                      aria-current={active ? 'true' : undefined}
                    >
                      {p.title}
                      {p.kind === 'landing' ? ' (Funnel)' : ''}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className={styles.toolbarGroup}>
              <span className={styles.toolbarLabel}>Header</span>
              <div className={styles.pillRow}>
                {manifest.customisation.headerStyles.map((h) => {
                  const active = h === headerStyle;
                  return (
                    <Link
                      key={h}
                      href={link({ header: h })}
                      className={active ? styles.pillActive : styles.pillLink}
                      aria-current={active ? 'true' : undefined}
                    >
                      {h.charAt(0).toUpperCase() + h.slice(1)}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className={styles.toolbarGroup}>
              <span className={styles.toolbarLabel}>Viewport</span>
              <div className={styles.pillRow} role="group" aria-label="Preview size">
                {(Object.keys(DEVICES) as Device[]).map((d) => {
                  const active = d === device;
                  return (
                    <Link
                      key={d}
                      href={link({ device: d })}
                      className={active ? styles.pillActive : styles.pillLink}
                      aria-current={active ? 'true' : undefined}
                    >
                      {DEVICES[d].label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>

          <section aria-label="Live theme preview">
            <div className={styles.deviceFrameWrap}>
              <iframe
                className={styles.deviceFrame}
                style={{ width: DEVICES[device].width }}
                src={frameSrc}
                title={`${manifest.name} theme, ${DEVICES[device].label.toLowerCase()} preview of ${activePage.title}`}
                sandbox=""
                loading="lazy"
              />
            </div>
            <p className={styles.muted} style={{ marginTop: '0.75rem' }}>
              Example content and free-licensed preview photography only. Your business’s own copy,
              photos and brand colours replace them when your site is built.
            </p>
          </section>
        </Stack>
      </Container>
    </main>
  );
}

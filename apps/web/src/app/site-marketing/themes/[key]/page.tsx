import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Badge, Container, Inline, Stack } from '@eds/ui';
import { industryLabel, loadCatalogueEntry } from '@/lib/themes.server';
import styles from '../../../surfaces.module.css';

const DEVICES = {
  phone: { label: 'Phone', width: '390px' },
  tablet: { label: 'Tablet', width: '768px' },
  desktop: { label: 'Desktop', width: '1200px' },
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
  const device: Device = requestedDevice && requestedDevice in DEVICES ? (requestedDevice as Device) : 'phone';
  const requestedPalette = first(query.palette);
  const palette = manifest.palettes.find((p) => p.key === requestedPalette) ?? manifest.palettes[0]!;

  const link = (next: { device?: Device; palette?: string }) =>
    `/themes/${entry.key}?device=${next.device ?? device}&palette=${next.palette ?? palette.key}`;
  const frameSrc = `/themes/${entry.key}/preview?palette=${encodeURIComponent(palette.key)}`;

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <nav aria-label="Breadcrumb">
            <Link href="/themes">All themes</Link>
          </nav>
          <header>
            <h1>{manifest.name}</h1>
            <p className={styles.lead}>{entry.description}</p>
            <p className={styles.muted}>
              <Badge tone={entry.tier === 'essential' ? 'success' : 'info'}>
                {entry.tier === 'essential' ? 'Included' : entry.tier}
              </Badge>{' '}
              For {industryLabel(entry.industryKey)} · version {entry.version}
            </p>
          </header>

          <section aria-labelledby="palette-heading">
            <Stack gap={2}>
              <h2 id="palette-heading">Colour palettes</h2>
              <Inline gap={3} style={{ flexWrap: 'wrap' }}>
                {manifest.palettes.map((p) => (
                  <Link key={p.key} href={link({ palette: p.key })} aria-current={p.key === palette.key ? 'true' : undefined}>
                    <span className={styles.swatchRow} aria-hidden="true">
                      {(['background', 'primary', 'accent'] as const).map((role) => (
                        <span key={role} className={styles.swatchDot} style={{ background: p.colours[role] }} />
                      ))}
                    </span>{' '}
                    {p.name}
                    {p.key === palette.key ? ' (showing)' : ''}
                  </Link>
                ))}
              </Inline>
            </Stack>
          </section>

          <section aria-labelledby="preview-heading">
            <Stack gap={3}>
              <h2 id="preview-heading">Preview</h2>
              <div className={styles.deviceTabs} role="group" aria-label="Preview size">
                {(Object.keys(DEVICES) as Device[]).map((d) => (
                  <Link key={d} href={link({ device: d })} aria-current={d === device ? 'true' : undefined}>
                    {DEVICES[d].label}
                    {d === device ? ' (showing)' : ''}
                  </Link>
                ))}
                <Link href={frameSrc}>Open full page</Link>
              </div>
              <div className={styles.deviceFrameWrap}>
                <iframe
                  className={styles.deviceFrame}
                  style={{ width: DEVICES[device].width }}
                  src={frameSrc}
                  title={`${manifest.name} theme, ${DEVICES[device].label.toLowerCase()} preview with example content`}
                  sandbox=""
                  loading="lazy"
                />
              </div>
              <p className={styles.muted}>
                Example content only. Your own words, photos and brand colours replace it when your website is built.
              </p>
            </Stack>
          </section>
        </Stack>
      </Container>
    </main>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { isIndustryKey, sampleSite, type DisplaySettings, type HeaderStyle } from '@eds/content-model';
import { SiteView } from '@eds/theme-kit';
import { PreviewBanner } from '@/components/PreviewBanner';
import { loadCatalogueEntry, loadRenderer } from '@/lib/themes.server';

// A theme rendered with sample content, shown in the catalogue. It is public, framed only by this
// site's own pages, never indexed and never touches a customer's data.

type Params = { key: string; path?: string[] };
type SearchParams = { [name: string]: string | string[] | undefined };

export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Theme preview' };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function SampleThemePreview({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const { key, path } = await params;
  const query = await searchParams;

  const found = await loadCatalogueEntry(key);
  if (!found) notFound();
  const theme = await loadRenderer(found.entry);
  if (!theme) notFound();
  const manifest = theme.manifest;
  if (!isIndustryKey(manifest.industry)) notFound();

  const paletteKey = manifest.palettes.find((p) => p.key === first(query.palette))?.key;
  const headerStyle = manifest.customisation.headerStyles.find((h) => h === first(query.header)) as HeaderStyle | undefined;
  const display: Partial<DisplaySettings> = headerStyle ? { headerStyle } : {};

  const site = {
    ...sampleSite(manifest.industry),
    brand: paletteKey ? { paletteKey } : {},
    display,
  };

  const slug = (path ?? []).join('/');
  if (!site.pages.some((p) => p.slug === slug)) notFound();

  const search = new URLSearchParams();
  if (paletteKey) search.set('palette', paletteKey);
  if (headerStyle) search.set('header', headerStyle);
  const suffix = search.size > 0 ? `?${search.toString()}` : '';
  const pageHref = (target: string) =>
    site.pages.some((p) => p.slug === target) ? `/themes/${key}/preview${target ? `/${target}` : ''}${suffix}` : null;

  return (
    <>
      <PreviewBanner kind="sample" />
      <SiteView site={site} theme={theme} pageSlug={slug} mode="sample" pageHref={pageHref} />
    </>
  );
}

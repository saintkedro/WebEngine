import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { loadDraftSite } from '@eds/domain-content';
import { SiteView } from '@eds/theme-kit';
import { loadTheme } from '@eds/theme-registry/load';
import { PreviewBanner } from '@/components/PreviewBanner';
import { runAs } from '@/lib/db.server';
import { previewSecret } from '@/lib/preview.server';
import { verifyPreviewToken } from '@/lib/preview-token';

// A customer's draft website, opened with a signed, expiring link on the preview host. The link
// grants read access to one business's draft and nothing else. Every failure answers 404, so the
// response never reveals whether a business exists.

type Params = { token: string; path?: string[] };

export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Draft preview' };

export default async function DraftPreview({ params }: { params: Promise<Params> }) {
  await connection();
  const { token, path } = await params;

  const secret = previewSecret();
  if (!secret) notFound();
  const verified = verifyPreviewToken(decodeURIComponent(token), secret);
  if (!verified.ok) notFound();

  // Trusted server code after the signature check above; it reads exactly one business.
  const loaded = await runAs({ kind: 'service' }, (tx) => loadDraftSite(tx, verified.businessId));
  if (!loaded) notFound();

  const theme = await loadTheme(loaded.themeKey, loaded.themeVersion);
  if (!theme) {
    throw new Error(`Theme ${loaded.themeKey}@${loaded.themeVersion} is not bundled with this release`);
  }

  const slug = (path ?? []).join('/');
  if (!loaded.site.pages.some((p) => p.slug === slug)) notFound();

  const pageHref = (target: string) =>
    loaded.site.pages.some((p) => p.slug === target) ? `/${token}${target ? `/${target}` : ''}` : null;
  const expires = new Date(verified.expiresAt * 1000);

  return (
    <>
      <PreviewBanner kind="draft">
        <span>Link expires at {expires.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}.</span>
      </PreviewBanner>
      <SiteView site={loaded.site} theme={theme} pageSlug={slug} mode="preview" pageHref={pageHref} />
    </>
  );
}

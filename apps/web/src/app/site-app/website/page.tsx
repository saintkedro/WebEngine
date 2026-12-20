import Link from 'next/link';
import type { Metadata } from 'next';
import { Alert, Badge, Button, Card, Container, Inline, Stack } from '@eds/ui';
import { loadDraftSite } from '@eds/domain-content';
import { createWebsiteAction, openDraftPreviewAction } from '@/lib/website-actions';
import { runAs } from '@/lib/db.server';
import { draftPreviewEnabled } from '@/lib/preview.server';
import { requireUser } from '@/lib/session.server';
import { canEditWebsite, resolveBusiness } from '@/lib/website-context.server';
import styles from '../../surfaces.module.css';

export const metadata: Metadata = { title: 'Website' };

type SearchParams = { [name: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function WebsitePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { identity } = await requireUser();
  const query = await searchParams;
  const membership = resolveBusiness(identity, first(query.business));

  if (!membership) {
    return (
      <main className={styles.page}>
        <Container>
          <Alert tone="info" title="No business yet">
            Your account is not linked to a business, so there is no website to manage.
          </Alert>
        </Container>
      </main>
    );
  }

  // Membership was verified above, so reading this one business as the service role is safe.
  const website = await runAs({ kind: 'service' }, (tx) => loadDraftSite(tx, membership.businessId));
  const canEdit = canEditWebsite(membership);
  const notice = first(query.notice);
  const error = first(query.error);
  const business = `?business=${membership.businessId}`;

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <header>
            <h1>Website</h1>
            <p className={styles.muted}>{membership.displayName}</p>
          </header>

          {notice && <Alert tone="success" title="Done">{notice}</Alert>}
          {error && <Alert tone="critical" title="That did not work">{error}</Alert>}

          {!website ? (
            <Card title="No website yet">
              <Stack gap={3}>
                <p>
                  We will set up a starter website for your industry: the pages and sections most businesses like
                  yours need, with simple example text for you to replace. Nothing is published until you have
                  reviewed and approved it.
                </p>
                {canEdit ? (
                  <form action={createWebsiteAction}>
                    <input type="hidden" name="businessId" value={membership.businessId} />
                    <Button type="submit">Create my draft website</Button>
                  </form>
                ) : (
                  <p className={styles.muted}>Ask the owner or an editor of this business to create it.</p>
                )}
              </Stack>
            </Card>
          ) : (
            <>
              <Card title="Your draft website">
                <Stack gap={3}>
                  <Inline gap={2}>
                    <Badge tone="warning">Draft</Badge>
                    <span className={styles.muted}>
                      {website.site.pages.length} pages · theme “{website.themeKey}” v{website.themeVersion}
                    </span>
                  </Inline>
                  <p>
                    This is a private draft. It is not published, and nobody outside your business can see it
                    unless you share a preview link.
                  </p>
                  <Inline gap={3} style={{ flexWrap: 'wrap' }}>
                    {draftPreviewEnabled() ? (
                      <form action={openDraftPreviewAction}>
                        <input type="hidden" name="businessId" value={membership.businessId} />
                        <Button type="submit" variant="secondary">Open draft preview</Button>
                      </form>
                    ) : (
                      <span className={styles.muted}>Draft previews are not switched on in this environment yet.</span>
                    )}
                    {canEdit && (
                      <>
                        <Link href={`/website/themes${business}`}>Change theme</Link>
                        <Link href={`/website/customise${business}`}>Colours and style</Link>
                      </>
                    )}
                  </Inline>
                </Stack>
              </Card>

              <Card title="Pages">
                <ul className={styles.list}>
                  {website.site.pages.map((page) => (
                    <li key={page.id}>
                      {page.title} <span className={styles.muted}>({page.sections.length} sections)</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </Stack>
      </Container>
    </main>
  );
}

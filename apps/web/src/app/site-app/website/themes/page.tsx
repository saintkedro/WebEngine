import Link from 'next/link';
import type { Metadata } from 'next';
import { Alert, Badge, Button, Card, Container, Inline, Stack } from '@eds/ui';
import { loadDraftSite } from '@eds/domain-content';
import { previewThemeSwitch, type SwitchPlan } from '@eds/domain-themes';
import { applyThemeAction } from '@/lib/website-actions';
import { runAs } from '@/lib/db.server';
import { requireUser } from '@/lib/session.server';
import { industryLabel, loadCatalogue } from '@/lib/themes.server';
import { canEditWebsite, resolveBusiness } from '@/lib/website-context.server';
import styles from '../../../surfaces.module.css';

export const metadata: Metadata = { title: 'Change theme' };

type SearchParams = { [name: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ChangeThemePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { identity } = await requireUser();
  const query = await searchParams;
  const membership = resolveBusiness(identity, first(query.business));
  const business = membership ? `?business=${membership.businessId}` : '';

  const website = membership ? await runAs({ kind: 'service' }, (tx) => loadDraftSite(tx, membership.businessId)) : null;
  if (!membership || !website) {
    return (
      <main className={styles.page}>
        <Container>
          <Stack gap={3}>
            <Alert tone="info" title="Create your draft website first">
              Themes apply to a website. <Link href={`/website${business}`}>Go to Website</Link>
            </Alert>
          </Stack>
        </Container>
      </main>
    );
  }

  const canEdit = canEditWebsite(membership);
  const catalogue = await loadCatalogue();
  const current = catalogue.themes.find((t) => t.key === website.themeKey);
  const industry = current?.industryKey;
  const choices = catalogue.themes.filter(
    (t) => t.industryKey === industry || (industry !== undefined && t.manifest.secondaryIndustries.includes(industry)),
  );

  const plans = new Map<string, SwitchPlan | null>();
  for (const theme of choices) {
    if (theme.key === website.themeKey) continue;
    try {
      plans.set(
        theme.key,
        await runAs({ kind: 'service' }, (tx) =>
          previewThemeSwitch(tx, { businessId: membership.businessId, themeKey: theme.key, requestedBy: identity.userId }),
        ),
      );
    } catch {
      plans.set(theme.key, null);
    }
  }

  const notice = first(query.notice);
  const error = first(query.error);

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <header>
            <nav aria-label="Breadcrumb"><Link href={`/website${business}`}>Website</Link></nav>
            <h1>Change theme</h1>
            <p className={styles.lead}>
              Switching theme changes how your website looks. Your pages, words and photos are never changed or
              deleted, and you can switch back at any time.
            </p>
          </header>

          {notice && <Alert tone="success" title="Done">{notice}</Alert>}
          {error && <Alert tone="critical" title="That did not work">{error}</Alert>}
          {!canEdit && <Alert tone="info" title="View only">You can look at themes, but only owners and editors can change them.</Alert>}

          <div className={styles.themeGrid}>
            {choices.map((theme) => {
              const isCurrent = theme.key === website.themeKey;
              const plan = plans.get(theme.key) ?? null;
              const palette = theme.manifest.palettes[0]!;
              return (
                <Card key={theme.key} title={theme.name}>
                  <Stack gap={3}>
                    <ul className={styles.swatchRow} aria-hidden="true">
                      {(['background', 'surface', 'primary', 'accent'] as const).map((role) => (
                        <li key={role}><span className={styles.swatchDot} style={{ background: palette.colours[role] }} /></li>
                      ))}
                    </ul>
                    <p>{theme.description}</p>
                    <Inline gap={2}>
                      {isCurrent && <Badge tone="success">Current theme</Badge>}
                      {theme.tier !== 'essential' && <Badge tone="info">{theme.tier}</Badge>}
                      <span className={styles.muted}>{industryLabel(theme.industryKey)}</span>
                    </Inline>

                    {plan && plan.warnings.length > 0 && (
                      <ul className={styles.list}>
                        {plan.warnings.map((w) => <li key={w}>{w}</li>)}
                      </ul>
                    )}
                    {plan && plan.blockers.length > 0 && (
                      <Alert tone="warning" title="Not available yet">{plan.blockers.join(' ')}</Alert>
                    )}
                    {plan && plan.variantChanges.length === 0 && plan.themeHiddenSectionIds.length === 0 && plan.canApply && (
                      <p className={styles.muted}>Everything on your website works in this theme.</p>
                    )}

                    <Inline gap={3} style={{ flexWrap: 'wrap' }}>
                      <Link href={`/themes/${theme.key}`}>See example</Link>
                      {!isCurrent && canEdit && plan?.canApply && (
                        <form action={applyThemeAction}>
                          <input type="hidden" name="businessId" value={membership.businessId} />
                          <input type="hidden" name="themeKey" value={theme.key} />
                          <Button type="submit" size="sm">Use this theme</Button>
                        </form>
                      )}
                    </Inline>
                  </Stack>
                </Card>
              );
            })}
          </div>
        </Stack>
      </Container>
    </main>
  );
}

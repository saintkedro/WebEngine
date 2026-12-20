import Link from 'next/link';
import type { Metadata } from 'next';
import { Alert, Button, Container, Field, Input, Stack } from '@eds/ui';
import { readBrandSettings, readDisplaySettings } from '@eds/content-model';
import { loadDraftSite } from '@eds/domain-content';
import { saveCustomisationAction } from '@/lib/website-actions';
import { runAs } from '@/lib/db.server';
import { requireUser } from '@/lib/session.server';
import { loadCatalogueEntry } from '@/lib/themes.server';
import { canEditWebsite, resolveBusiness } from '@/lib/website-context.server';
import styles from '../../../surfaces.module.css';

export const metadata: Metadata = { title: 'Colours and style' };

type SearchParams = { [name: string]: string | string[] | undefined };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const LABELS: Record<string, string> = {
  bar: 'Logo left, links right', centered: 'Centred logo', minimal: 'Minimal',
  compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious',
  square: 'Square corners', rounded: 'Rounded corners', pill: 'Pill-shaped',
};

export default async function CustomisePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { identity } = await requireUser();
  const query = await searchParams;
  const membership = resolveBusiness(identity, first(query.business));
  const business = membership ? `?business=${membership.businessId}` : '';
  const website = membership ? await runAs({ kind: 'service' }, (tx) => loadDraftSite(tx, membership.businessId)) : null;
  const found = website ? await loadCatalogueEntry(website.themeKey) : null;

  if (!membership || !website || !found) {
    return (
      <main className={styles.page}>
        <Container>
          <Alert tone="info" title="Nothing to customise yet">
            Create your draft website first. <Link href={`/website${business}`}>Go to Website</Link>
          </Alert>
        </Container>
      </main>
    );
  }

  const manifest = found.entry.manifest;
  const brand = readBrandSettings(website.site.brand);
  const display = readDisplaySettings(website.site.display);
  const canEdit = canEditWebsite(membership);
  const c = manifest.customisation;
  const notice = first(query.notice);
  const error = first(query.error);

  const selected = {
    palette: brand.paletteKey ?? manifest.defaultPaletteKey,
    font: brand.fontPairingKey ?? manifest.defaultFontPairingKey,
    header: display.headerStyle ?? c.defaultHeaderStyle,
    density: display.density ?? c.defaultDensity,
    buttons: display.buttonShape ?? c.defaultButtonShape,
  };

  return (
    <main className={styles.page}>
      <Container>
        <Stack gap={5}>
          <header>
            <nav aria-label="Breadcrumb"><Link href={`/website${business}`}>Website</Link></nav>
            <h1>Colours and style</h1>
            <p className={styles.lead}>
              Choices for the {manifest.name} theme. Every palette is checked so text stays easy to read.
            </p>
          </header>

          {notice && <Alert tone="success" title="Saved">{notice}</Alert>}
          {error && <Alert tone="critical" title="Not saved">{error}</Alert>}
          {!canEdit && <Alert tone="info" title="View only">Only owners and editors can change these.</Alert>}

          <form action={saveCustomisationAction}>
            <input type="hidden" name="businessId" value={membership.businessId} />
            <Stack gap={4}>
              <fieldset className={styles.optionGroup} disabled={!canEdit}>
                <legend>Colour palette</legend>
                {manifest.palettes.map((palette) => (
                  <label key={palette.key} className={styles.option}>
                    <input type="radio" name="paletteKey" value={palette.key} defaultChecked={selected.palette === palette.key} />
                    <span className={styles.swatchRow} aria-hidden="true">
                      {(['background', 'surface', 'primary', 'accent', 'text'] as const).map((role) => (
                        <span key={role} className={styles.swatchDot} style={{ background: palette.colours[role] }} />
                      ))}
                    </span>
                    {palette.name}
                  </label>
                ))}
              </fieldset>

              {c.customColours && (
                <fieldset className={styles.optionGroup} disabled={!canEdit}>
                  <legend>Your own brand colours (optional)</legend>
                  <label className={styles.option}>
                    <input type="checkbox" name="useCustomColours" defaultChecked={Boolean(brand.customColours)} />
                    Use my brand colours
                  </label>
                  <Field label="Main colour" hint="Six-digit hex, for example #1a73e8. Used for buttons and links.">
                    {(control) => (
                      <Input {...control} name="primary" defaultValue={brand.customColours?.primary ?? ''} pattern="#[0-9a-fA-F]{6}" maxLength={7} />
                    )}
                  </Field>
                  <Field label="Accent colour (optional)" hint="Used for small highlights.">
                    {(control) => (
                      <Input {...control} name="accent" defaultValue={brand.customColours?.accent ?? ''} pattern="#[0-9a-fA-F]{6}" maxLength={7} />
                    )}
                  </Field>
                  <p className={styles.muted}>
                    If a colour would make text hard to read on this theme, we will tell you and keep your last
                    saved colours.
                  </p>
                </fieldset>
              )}

              <fieldset className={styles.optionGroup} disabled={!canEdit}>
                <legend>Fonts</legend>
                {manifest.fontPairings.map((pairing) => (
                  <label key={pairing.key} className={styles.option}>
                    <input type="radio" name="fontPairingKey" value={pairing.key} defaultChecked={selected.font === pairing.key} />
                    {pairing.name}
                  </label>
                ))}
              </fieldset>

              {([
                ['headerStyle', 'Header', c.headerStyles, selected.header],
                ['density', 'Spacing', c.densities, selected.density],
                ['buttonShape', 'Buttons', c.buttonShapes, selected.buttons],
              ] as const).map(([name, label, options, value]) => (
                <fieldset key={name} className={styles.optionGroup} disabled={!canEdit}>
                  <legend>{label}</legend>
                  {options.map((option) => (
                    <label key={option} className={styles.option}>
                      <input type="radio" name={name} value={option} defaultChecked={value === option} />
                      {LABELS[option] ?? option}
                    </label>
                  ))}
                </fieldset>
              ))}

              {canEdit && <Button type="submit">Save my choices</Button>}
            </Stack>
          </form>
        </Stack>
      </Container>
    </main>
  );
}

import { Field, Input, Stack } from '@eds/ui';
import type { CatalogueTheme } from '@eds/domain-themes';
import styles from '@/app/surfaces.module.css';

// Form sections shared by "New project" and the provisioning card on a project. Plain server
// rendered controls: the forms work without client JavaScript.

export interface BusinessDefaults {
  displayName?: string | null;
  ownerEmail?: string | null;
  contactPhone?: string | null;
}

export function BusinessFields({ industryKey, defaults = {} }: { industryKey: string; defaults?: BusinessDefaults }) {
  return (
    <Stack gap={4}>
      <input type="hidden" name="industryKey" value={industryKey} />
      <div className={styles.formGrid}>
        <Field label="Business name" required>
          {(c) => <Input {...c} name="displayName" defaultValue={defaults.displayName ?? ''} maxLength={120} />}
        </Field>
        <Field label="Web name (slug)" hint="Optional. Made from the business name when left empty.">
          {(c) => <Input {...c} name="slug" pattern="[a-z0-9][a-z0-9\-]{1,61}[a-z0-9]" maxLength={63} />}
        </Field>
        <Field label="Owner’s email address" hint="The owner is invited to the Website Manager at this address." required>
          {(c) => <Input {...c} name="ownerEmail" type="email" defaultValue={defaults.ownerEmail ?? ''} maxLength={254} />}
        </Field>
        <Field label="Business phone">
          {(c) => <Input {...c} name="contactPhone" type="tel" defaultValue={defaults.contactPhone ?? ''} maxLength={40} />}
        </Field>
        <Field label="WhatsApp number">
          {(c) => <Input {...c} name="whatsappNumber" type="tel" maxLength={40} />}
        </Field>
        <Field label="Public contact email">
          {(c) => <Input {...c} name="contactEmail" type="email" maxLength={254} />}
        </Field>
        <Field label="City">{(c) => <Input {...c} name="city" maxLength={80} />}</Field>
        <Field label="State">{(c) => <Input {...c} name="stateRegion" maxLength={80} />}</Field>
      </div>
    </Stack>
  );
}

/** One radio group across every theme and palette: the value is "themeKey:paletteKey". */
export function DesignPicker({ themes, previewOrigin }: { themes: CatalogueTheme[]; previewOrigin: string }) {
  if (themes.length === 0) {
    return <p className={styles.muted}>No published Essential theme exists for this industry yet.</p>;
  }
  return (
    <div className={styles.designGrid}>
      {themes.map((theme, themeIndex) => (
        <fieldset key={theme.key} className={styles.designCard}>
          <legend>{theme.name}</legend>
          <p className={styles.muted}>{theme.description}</p>
          {theme.manifest.palettes.map((palette) => (
            <label key={palette.key} className={styles.option}>
              <input
                type="radio"
                name="design"
                value={`${theme.key}:${palette.key}`}
                defaultChecked={themeIndex === 0 && palette.key === theme.manifest.defaultPaletteKey}
                required
              />
              <span className={styles.swatchRow} aria-hidden="true">
                {(['background', 'surface', 'primary', 'accent', 'text'] as const).map((role) => (
                  <span key={role} className={styles.swatchDot} style={{ background: palette.colours[role] }} />
                ))}
              </span>
              {palette.name}
            </label>
          ))}
          <a href={`${previewOrigin}/themes/${theme.key}/preview`} target="_blank" rel="noopener noreferrer">
            Preview {theme.name} (opens in a new tab)
          </a>
        </fieldset>
      ))}
    </div>
  );
}

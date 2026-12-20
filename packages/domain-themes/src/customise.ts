import type { Sql } from '@eds/db';
import {
  brandSettings,
  readBrandSettings,
  readDisplaySettings,
  validateBrandSettings,
  BUTTON_SHAPES,
  DENSITIES,
  HEADER_STYLES,
  type SettingsIssue,
} from '@eds/content-model';
import { z } from 'zod';
import { assertCanEditWebsite, readManifest, WebsiteError } from '@eds/domain-content';

// The customisation panel's save path. The server re-validates everything the panel validated, so
// a hand-made request cannot store a colour combination that fails contrast or an option the
// theme does not offer. The logo is carried over untouched: uploads arrive with the media library.

const input = z.object({
  paletteKey: z.string().max(48).optional(),
  fontPairingKey: z.string().max(48).optional(),
  customColours: brandSettings.shape.customColours,
  headerStyle: z.enum(HEADER_STYLES).optional(),
  density: z.enum(DENSITIES).optional(),
  buttonShape: z.enum(BUTTON_SHAPES).optional(),
});
export type CustomisationInput = z.input<typeof input>;

export interface CustomisationRequest {
  businessId: string;
  requestedBy: string;
  settings: unknown;
}

export type CustomisationResult = { ok: true } | { ok: false; issues: SettingsIssue[] };

export async function saveCustomisation(tx: Sql, request: CustomisationRequest): Promise<CustomisationResult> {
  await assertCanEditWebsite(tx, request.businessId, request.requestedBy);

  const parsed = input.safeParse(request.settings);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'settings',
        message: 'This setting is not valid.',
      })),
    };
  }
  const wanted = parsed.data;

  const { rows } = await tx.query<{ id: string; brand_settings: unknown; display_settings: unknown; manifest: unknown }>(
    `select w.id, w.brand_settings, w.display_settings, tv.manifest
       from public.websites w join public.theme_versions tv on tv.id = w.theme_version_id
      where w.business_id = $1 for update of w`,
    [request.businessId],
  );
  const website = rows[0];
  if (!website) throw new WebsiteError('not_found', 'This business has no website yet.');
  const manifest = readManifest(website.manifest);

  const currentBrand = readBrandSettings(website.brand_settings);
  const currentDisplay = readDisplaySettings(website.display_settings);

  const brand = {
    ...(currentBrand.logo ? { logo: currentBrand.logo } : {}),
    ...(wanted.paletteKey ? { paletteKey: wanted.paletteKey } : {}),
    ...(wanted.fontPairingKey ? { fontPairingKey: wanted.fontPairingKey } : {}),
    ...(wanted.customColours ? { customColours: wanted.customColours } : {}),
  };
  const display = {
    themeHiddenSectionIds: currentDisplay.themeHiddenSectionIds,
    ...(wanted.headerStyle ? { headerStyle: wanted.headerStyle } : {}),
    ...(wanted.density ? { density: wanted.density } : {}),
    ...(wanted.buttonShape ? { buttonShape: wanted.buttonShape } : {}),
  };

  const issues = validateBrandSettings(manifest, brand, display);
  if (issues.length > 0) return { ok: false, issues };

  await tx.query('update public.websites set brand_settings = $2::jsonb, display_settings = $3::jsonb where id = $1', [
    website.id, JSON.stringify(brand), JSON.stringify(display),
  ]);
  await tx.query(`select private.log_audit('website.customised', $1, 'website', $2, $3::jsonb, $4::jsonb)`, [
    request.businessId,
    website.id,
    JSON.stringify({ brand: website.brand_settings, display: website.display_settings }),
    JSON.stringify({ brand, display, requestedBy: request.requestedBy }),
  ]);
  return { ok: true };
}

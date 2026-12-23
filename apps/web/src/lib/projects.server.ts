import 'server-only';
import type { Sql } from '@eds/db';
import { listPublishedThemes, type CatalogueTheme } from '@eds/domain-themes';
import { hostConfig, originFor } from './env.ts';

export interface IndustryOption {
  key: string;
  name: string;
}

export async function listIndustries(tx: Sql): Promise<IndustryOption[]> {
  const { rows } = await tx.query<IndustryOption>('select key, name from public.industries where active order by name');
  return rows;
}

/** Essential themes only: a paid theme needs the business's entitlement, which provisioning does not grant. */
export async function provisioningThemes(tx: Sql, industryKey: string): Promise<CatalogueTheme[]> {
  return (await listPublishedThemes(tx, { industryKey })).filter((theme) => theme.tier === 'essential');
}

/** Where the public theme previews live, for "Preview" links in EDS Admin. */
export function themePreviewOrigin(): string {
  return originFor(hostConfig().marketingHost);
}

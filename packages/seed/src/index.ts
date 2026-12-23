import { withActor, type Db, type Sql } from '@eds/db';
import {
  addIncludedItem,
  approvePrice,
  createPriceDraft,
  createProduct,
  findProductBySku,
  publishPrice,
  setProductFeatureGrants,
  submitPriceForApproval,
  upsertFeatureDefinition,
} from '@eds/domain-pricing';
import { syncThemeRegistry, type SyncReport } from '@eds/domain-themes';
import { syncWorkflowTemplates, WORKFLOW_TEMPLATES, type WorkflowSyncReport } from '@eds/domain-workflow';
import { THEME_MANIFESTS } from '@eds/theme-registry';
import { FEATURES, INDUSTRIES, PRODUCTS } from './data.ts';

export interface SeedReport {
  industries: number;
  features: number;
  productsCreated: string[];
  pricesPublished: string[];
  skipped: string[];
  themes: SyncReport;
  workflows: WorkflowSyncReport;
}

export interface SeedOptions {
  /**
   * Publish the Essential themes that are still drafts. Off by default: publishing a theme is a
   * release decision, taken after its quality gate has passed. Never republishes a theme an
   * administrator has unpublished.
   */
  publishEssentialThemes?: boolean;
}

async function seedIndustries(tx: Sql): Promise<number> {
  for (const industry of INDUSTRIES) {
    await tx.query(
      `insert into public.industries (key, name) values ($1, $2)
       on conflict (key) do update set name = excluded.name`,
      [industry.key, industry.name],
    );
  }
  return INDUSTRIES.length;
}

async function hasPublishedPrice(tx: Sql, productId: string, currency: string, interval: string) {
  const { rows } = await tx.query(
    `select 1 from public.price_records
      where product_id = $1 and currency = $2 and billing_interval = $3
        and status in ('published', 'superseded')
      limit 1`,
    [productId, currency, interval],
  );
  return rows.length > 0;
}

/**
 * Seeds reference data and the initial catalogue. Idempotent: existing products
 * and published prices are left untouched, so it never overrides admin changes.
 * Runs as the system actor (service role); audit events record actor 'system'.
 */
export async function runSeed(db: Db, now: Date = new Date(), options: SeedOptions = {}): Promise<SeedReport> {
  return withActor(db, { kind: 'service' }, async (tx) => {
    const report: SeedReport = {
      industries: await seedIndustries(tx),
      features: 0,
      productsCreated: [],
      pricesPublished: [],
      skipped: [],
      themes: { themesCreated: [], versionsCreated: [], draftVersionsUpdated: [], unchanged: [], published: [] },
      workflows: { templatesCreated: [], versionsPublished: [], unchanged: [] },
    };

    for (const feature of FEATURES) {
      await upsertFeatureDefinition(tx, feature);
      report.features += 1;
    }

    const ids = new Map<string, string>();
    for (const seed of PRODUCTS) {
      const existing = await findProductBySku(tx, seed.product.sku);
      if (existing) {
        ids.set(seed.product.sku, existing.id);
        report.skipped.push(`product ${seed.product.sku} exists`);
        continue;
      }
      const created = await createProduct(tx, seed.product);
      await setProductFeatureGrants(tx, created.id, seed.grants);
      ids.set(seed.product.sku, created.id);
      report.productsCreated.push(seed.product.sku);
    }

    for (const seed of PRODUCTS) {
      const productId = ids.get(seed.product.sku)!;
      for (const include of seed.includes ?? []) {
        await addIncludedItem(tx, productId, ids.get(include.sku)!, include.quantity, include.notes);
      }

      if (!seed.price) continue;
      if (await hasPublishedPrice(tx, productId, seed.price.currency, seed.price.billingInterval)) {
        report.skipped.push(`price for ${seed.product.sku} already published`);
        continue;
      }
      const draft = await createPriceDraft(tx, { productId, effectiveFrom: now, ...seed.price });
      await submitPriceForApproval(tx, draft.id);
      await approvePrice(tx, draft.id);
      await publishPrice(tx, draft.id);
      report.pricesPublished.push(`${seed.product.sku} ${seed.price.currency} v${draft.version}`);
    }

    report.themes = await syncThemeRegistry(tx, THEME_MANIFESTS, {
      publishEssential: options.publishEssentialThemes ?? false,
    });

    // Workflow templates are data. A changed definition becomes the next version; projects
    // already running keep theirs.
    report.workflows = await syncWorkflowTemplates(tx, WORKFLOW_TEMPLATES);

    await tx.query(
      `select private.log_audit('seed.run', null, 'seed', null, null, $1::jsonb)`,
      [JSON.stringify(report)],
    );
    return report;
  });
}

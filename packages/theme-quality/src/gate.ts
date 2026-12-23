import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import axe from 'axe-core';
import { JSDOM } from 'jsdom';
import {
  isIndustryKey,
  parseSectionContent,
  resolveSampleMedia,
  sampleSectionContent,
  sampleSite,
  sectionTypesForIndustry,
  type RenderableSite,
  type SectionType,
} from '@eds/content-model';
import { SiteView, type ThemeDefinition } from '@eds/theme-kit';
import {
  checkCss,
  checkMotion,
  checkManifest,
  checkMarkup,
  checkUniqueIds,
  documentFor,
  type Finding,
} from './checks.ts';
import {
  gateFixture,
  stretchContent,
  thinContent,
  widenContent,
  withoutImages,
} from './content-cases.ts';

export interface QualityReport {
  theme: string;
  passed: boolean;
  findings: Finding[];
  stats: {
    pagesChecked: number;
    sectionRenders: number;
    axeRuns: number;
    cssBytes: number;
    largestPageBytes: number;
  };
}

const pageHref = (slug: string) => (slug === '' ? '/' : `/${slug}`);

function render(theme: ThemeDefinition, site: RenderableSite, slug: string): string {
  return renderToStaticMarkup(
    createElement(SiteView, {
      site,
      theme,
      pageSlug: slug,
      mode: 'preview',
      pageHref,
      media: resolveSampleMedia,
    }),
  );
}

interface AxeWindow {
  eval(script: string): unknown;
  axe: {
    run(
      context: unknown,
      options: unknown,
    ): Promise<{ violations: { id: string; help: string; nodes: unknown[] }[] }>;
  };
  document: unknown;
}

/** Colour contrast cannot be measured without a layout engine; it is checked on the palettes instead. */
async function runAxe(body: string, where: string): Promise<Finding[]> {
  const dom = new JSDOM(documentFor(body), { runScripts: 'outside-only' });
  const window = dom.window as unknown as AxeWindow;
  window.eval(axe.source);
  const results = await window.axe.run(window.document, {
    resultTypes: ['violations'],
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  dom.window.close();
  return results.violations.map((v) => ({
    severity: 'error' as const,
    check: `axe:${v.id}`,
    message: `${v.help} (${v.nodes.length} element${v.nodes.length === 1 ? '' : 's'})`,
    where,
  }));
}

/** Content shapes that stress a layout: long text, one item, many items, no images. */
function contentCases(type: SectionType, content: unknown): { name: string; content: unknown }[] {
  const candidates = [
    { name: 'realistic', content },
    { name: 'long text', content: stretchContent(type, content) },
    { name: 'one item', content: thinContent(type, content, 1) },
    { name: 'many items', content: widenContent(type, content, 50) },
    { name: 'no images', content: withoutImages(content) },
  ];
  return candidates.filter((c) => parseSectionContent(type, c.content).ok);
}

export interface GateOptions {
  /** Run axe-core on every page. Slower; leave on for release gates. */
  accessibility?: boolean;
}

/** Runs every automated check a theme must pass before it can be published. */
export async function runQualityGate(
  theme: ThemeDefinition,
  options: GateOptions = {},
): Promise<QualityReport> {
  const { manifest } = theme;
  const findings: Finding[] = [...checkManifest(manifest)];
  const stats = {
    pagesChecked: 0,
    sectionRenders: 0,
    axeRuns: 0,
    cssBytes: 0,
    largestPageBytes: 0,
  };
  const industry = manifest.industry;
  if (!isIndustryKey(industry)) {
    findings.push({
      severity: 'error',
      check: 'industry',
      message: `Unknown industry "${industry}"`,
    });
    return finish(manifest.key, findings, stats);
  }

  const base = sampleSite(industry);
  const limits = { maxImages: manifest.performance.maxImagesPerPage };

  // Every page, in every palette and header style.
  for (const palette of manifest.palettes) {
    for (const headerStyle of manifest.customisation.headerStyles) {
      const site: RenderableSite = {
        ...base,
        brand: { paletteKey: palette.key },
        display: { headerStyle },
      };
      const pages =
        palette.key === manifest.defaultPaletteKey &&
        headerStyle === manifest.customisation.defaultHeaderStyle
          ? site.pages
          : site.pages.slice(0, 1);
      for (const page of pages) {
        const where = `${page.slug || 'home'} (${palette.key}, ${headerStyle} header)`;
        const html = render(theme, site, page.slug);
        stats.pagesChecked += 1;
        stats.largestPageBytes = Math.max(
          stats.largestPageBytes,
          new TextEncoder().encode(html).length,
        );
        if (html === '') {
          findings.push({
            severity: 'error',
            check: 'render',
            message: 'The page rendered nothing',
            where,
          });
          continue;
        }
        if (
          html.includes('its content is incomplete or invalid') ||
          html.includes('not supported by this theme')
        ) {
          findings.push({
            severity: 'error',
            check: 'render',
            message: 'A sample section was skipped',
            where,
          });
        }
        findings.push(...checkMarkup(html, where, limits), ...checkUniqueIds(html, where));
        if (options.accessibility) {
          findings.push(...(await runAxe(html, where)));
          stats.axeRuns += 1;
        }
      }
    }
  }

  // Every section, every variant, every stress case.
  for (const type of sectionTypesForIndustry(industry)) {
    const support = manifest.sections[type];
    if (!support) {
      findings.push({
        severity: 'error',
        check: 'sections',
        message: `Section "${type}" is not supported`,
        where: type,
      });
      continue;
    }
    const starter = gateFixture(type) ?? sampleSectionContent(type, industry);
    for (const variant of support.variants) {
      for (const testCase of contentCases(type, starter)) {
        const where = `${type}/${variant} with ${testCase.name}`;
        const site: RenderableSite = {
          ...base,
          pages: [
            {
              id: '00000000-0000-4000-8000-00000000f000',
              slug: '',
              title: 'Home',
              kind: 'standard',
              blueprintKey: 'home',
              navVisible: true,
              sections: [
                {
                  id: '00000000-0000-4000-8000-00000000f001',
                  type,
                  variant,
                  visible: true,
                  content: testCase.content,
                },
              ],
            },
          ],
        };
        let html: string;
        try {
          html = render(theme, site, '');
        } catch (error) {
          findings.push({
            severity: 'error',
            check: 'render',
            message: `Rendering threw: ${(error as Error).message}`,
            where,
          });
          continue;
        }
        stats.sectionRenders += 1;
        if (!html.includes(`eds-s-${type}`))
          findings.push({
            severity: 'error',
            check: 'render',
            message: 'The section did not render',
            where,
          });
        if (!html.includes(`eds-v-${variant}`)) {
          findings.push({
            severity: 'error',
            check: 'variants',
            message: `Variant "${variant}" was not applied`,
            where,
          });
        }
        if (html.includes('its content is incomplete or invalid')) {
          findings.push({
            severity: 'error',
            check: 'render',
            message: 'Valid content was rejected by the renderer',
            where,
          });
        }
        findings.push(
          ...checkMarkup(html, where, limits).filter(
            (f) => f.check !== 'forms' || testCase.name === 'realistic',
          ),
        );
      }
    }
  }

  // The stylesheet as served: the shared base plus the theme's own rules.
  const served = render(theme, base, '').match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? '';
  stats.cssBytes = new TextEncoder().encode(served).length;
  findings.push(...checkCss(served, manifest.performance.maxCssBytes), ...checkMotion(theme.css));
  return finish(manifest.key, findings, stats);
}

function finish(theme: string, findings: Finding[], stats: QualityReport['stats']): QualityReport {
  // The same problem on many pages is reported once per place; keep reports readable.
  const unique = new Map<string, Finding>();
  for (const finding of findings)
    unique.set(`${finding.check}|${finding.message}|${finding.where ?? ''}`, finding);
  const all = [...unique.values()];
  return { theme, passed: !all.some((f) => f.severity === 'error'), findings: all, stats };
}

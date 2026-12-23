import type { ReactNode } from 'react';
import {
  isSectionType,
  parseSectionContent,
  readDisplaySettings,
  resolveTokens,
  SECTIONS,
  supportedVariant,
  type ImageRef,
  type RenderablePage,
  type RenderableSite,
  type SectionType,
} from '@eds/content-model';
import { BASE_CSS } from './base-css.ts';
import { BASE_RENDERERS } from './renderers.ts';
import { StandardShell } from './shell.tsx';
import type {
  RenderContext,
  RenderMode,
  ResolvedMedia,
  SectionProps,
  SectionRenderer,
  ThemeDefinition,
} from './types.ts';

export interface SiteViewProps {
  site: RenderableSite;
  theme: ThemeDefinition;
  /** Slug of the page to render. '' is the home page. */
  pageSlug: string;
  mode: RenderMode;
  /** URL of a page of this site. Return null for a page that does not exist. */
  pageHref: (slug: string) => string | null;
  media?: (ref: ImageRef) => ResolvedMedia | null;
  enquiryAction?: string;
}

interface PlannedSection {
  id: string;
  type: SectionType;
  variant: string;
  content: unknown;
}

interface PagePlan {
  sections: PlannedSection[];
  /** Why sections were left out, shown in previews only. */
  skipped: { id: string; type: string; reason: string }[];
}

const cssCache = new WeakMap<ThemeDefinition, string>();
function cssFor(theme: ThemeDefinition): string {
  let css = cssCache.get(theme);
  if (css === undefined) {
    css = `${BASE_CSS}\n${theme.css}`;
    cssCache.set(theme, css);
  }
  return css;
}

/** The full stylesheet delivered for a theme: the base styles plus the theme's own. */
export function themeStylesheet(theme: ThemeDefinition): string {
  return cssFor(theme);
}

/**
 * Decides which sections of a page are rendered, and why others are not. Content is
 * untrusted JSON, so every section is validated here before a renderer sees it.
 */
export function planPage(page: RenderablePage, theme: ThemeDefinition, display: unknown): PagePlan {
  const hidden = new Set(readDisplaySettings(display).themeHiddenSectionIds);
  const plan: PagePlan = { sections: [], skipped: [] };
  for (const section of page.sections) {
    if (!section.visible) continue;
    if (hidden.has(section.id)) {
      plan.skipped.push({
        id: section.id,
        type: section.type,
        reason: 'hidden because this theme does not support it',
      });
      continue;
    }
    if (!isSectionType(section.type)) {
      plan.skipped.push({ id: section.id, type: section.type, reason: 'unknown section type' });
      continue;
    }
    const variant = supportedVariant(theme.manifest, section.type, section.variant);
    if (variant === null) {
      plan.skipped.push({
        id: section.id,
        type: section.type,
        reason: 'not supported by this theme',
      });
      continue;
    }
    const parsed = parseSectionContent(section.type, section.content);
    if (!parsed.ok) {
      plan.skipped.push({
        id: section.id,
        type: section.type,
        reason: 'its content is incomplete or invalid',
      });
      continue;
    }
    plan.sections.push({ id: section.id, type: section.type, variant, content: parsed.content });
  }
  return plan;
}

function rendererFor(
  theme: ThemeDefinition,
  type: SectionType,
  variant: string,
): SectionRenderer<SectionType> {
  const custom = theme.renderers?.[`${type}:${variant}`] ?? theme.renderers?.[type];
  return (custom ?? BASE_RENDERERS[type]) as unknown as SectionRenderer<SectionType>;
}

const H1_SECTIONS = new Set<SectionType>(['hero', 'landing_hero']);

/**
 * Renders one page of a website in a theme. Returns null when the page does not
 * exist, so the caller can answer 404.
 */
export function SiteView(props: SiteViewProps): ReactNode {
  const { site, theme, pageSlug, mode } = props;
  const page = site.pages.find((p) => p.slug === pageSlug);
  if (!page) return null;

  const manifest = theme.manifest;
  const resolved = resolveTokens(manifest, site.brand, site.display);
  const plan = planPage(page, theme, site.display);

  const h1Owner = plan.sections.find((s) => H1_SECTIONS.has(s.type))?.id ?? null;
  const firstForm =
    plan.sections.find((s) => SECTIONS[s.type].enquiry !== undefined || s.type === 'contact_form')
      ?.id ?? null;

  const ctx: RenderContext = {
    site,
    business: site.business,
    page,
    catalogue: site.catalogue,
    manifest,
    mode,
    pageHref: props.pageHref,
    media: props.media ?? (() => null),
    ...(props.enquiryAction ? { enquiryAction: props.enquiryAction } : {}),
    firstFormSectionId: firstForm,
  };

  const layoutKind = page.kind === 'landing' ? 'landing' : page.slug === '' ? 'home' : 'inner';
  const Shell = theme.shells?.[manifest.layouts[layoutKind]] ?? StandardShell;

  return (
    <Shell ctx={ctx} resolved={resolved} themeKey={manifest.key} css={cssFor(theme)}>
      {h1Owner === null ? (
        <div className="eds-page-title">
          <div className="eds-container">
            <h1>{page.title}</h1>
          </div>
        </div>
      ) : null}
      {mode !== 'live' && plan.skipped.length > 0 ? (
        <aside className="eds-notice" role="note">
          <div className="eds-container">
            <p>Preview note: some sections are not shown.</p>
            <ul>
              {plan.skipped.map((s) => (
                <li key={s.id}>
                  {SECTIONS[s.type as SectionType]?.label ?? s.type}: {s.reason}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      ) : null}
      {plan.sections.map((section) => {
        const Renderer = rendererFor(theme, section.type, section.variant);
        const props: SectionProps = {
          id: section.id,
          type: section.type,
          variant: section.variant,
          content: section.content as SectionProps['content'],
          ctx,
          isH1: section.id === h1Owner,
        };
        return <Renderer key={section.id} {...props} />;
      })}
    </Shell>
  );
}

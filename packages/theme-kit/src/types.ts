import type { ReactNode } from 'react';
import type {
  Catalogue,
  ImageRef,
  RenderableBusiness,
  RenderablePage,
  RenderableSite,
  ResolvedTheme,
  SectionContent,
  SectionType,
  ThemeManifest,
} from '@eds/content-model';

export type RenderMode =
  /** Catalogue preview with sample content. */
  | 'sample'
  /** A customer's draft, seen through a signed preview link. */
  | 'preview'
  /** A published site. */
  | 'live';

export interface ResolvedMedia {
  src: string;
  width: number;
  height: number;
  srcSet?: string;
  sizes?: string;
}

/** Everything a section renderer may know about the page it sits on. */
export interface RenderContext {
  site: RenderableSite;
  business: RenderableBusiness;
  page: RenderablePage;
  catalogue: Catalogue;
  manifest: ThemeManifest;
  mode: RenderMode;
  /** The URL of another page of this site, or null if there is no such page. */
  pageHref(slug: string): string | null;
  /** Resolves an uploaded image. Null when it cannot be resolved (placeholders appear in previews). */
  media(ref: ImageRef): ResolvedMedia | null;
  /** Where enquiry forms post to. Without it forms are shown switched off. */
  enquiryAction?: string;
  /** Id of the first enquiry form on the page: the target of "form" links. */
  firstFormSectionId: string | null;
}

export interface SectionProps<T extends SectionType = SectionType> {
  id: string;
  type: T;
  variant: string;
  content: SectionContent<T>;
  ctx: RenderContext;
  /** True for the one section on the page that owns the h1. */
  isH1: boolean;
}

export type SectionRenderer<T extends SectionType = SectionType> = (
  props: SectionProps<T>,
) => ReactNode;

export interface ShellProps {
  ctx: RenderContext;
  resolved: ResolvedTheme;
  themeKey: string;
  css: string;
  children: ReactNode;
}

export type ShellComponent = (props: ShellProps) => ReactNode;

/** What a theme package exports (docs/07 section 2). */
export interface ThemeDefinition {
  manifest: ThemeManifest;
  /** Theme CSS, applied after the base stylesheet. */
  css: string;
  /**
   * Renderer overrides, keyed by section type or by `type:variant` (the more specific
   * key wins). Anything not overridden uses the base renderer.
   */
  renderers?: Partial<Record<string, SectionRenderer<never>>>;
  /** Layout shells by key. "standard" is built in. */
  shells?: Record<string, ShellComponent>;
}

import type { Catalogue } from './catalogue.ts';

// The input of the renderer: a website reduced to plain data. It is built from
// draft rows (preview), published snapshots (live) or sample content (catalogue
// previews), so a theme never knows where the content came from.

export interface RenderableBusiness {
  name: string;
  tagline?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  /** Address as one display line. */
  address?: string;
}

export type PageKind = 'standard' | 'landing' | 'legal';

export interface RenderableSection {
  id: string;
  type: string;
  /** null means "the theme's default variant". */
  variant: string | null;
  visible: boolean;
  /** Untrusted: validated against the section schema when rendered. */
  content: unknown;
}

export interface RenderablePage {
  id: string;
  /** '' for the home page. */
  slug: string;
  title: string;
  kind: PageKind;
  blueprintKey: string;
  navVisible: boolean;
  seoTitle?: string;
  seoDescription?: string;
  sections: RenderableSection[];
}

export interface RenderableSite {
  business: RenderableBusiness;
  pages: RenderablePage[];
  catalogue: Catalogue;
  /** Untrusted JSON: parsed and clamped by the renderer. */
  brand: unknown;
  display: unknown;
  /** True for sample content. Previews label it clearly. */
  isSample: boolean;
}

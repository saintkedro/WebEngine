import { JSDOM } from 'jsdom';
import {
  contrastRatio,
  isSectionType,
  readableOn,
  type ColourPalette,
  type ThemeManifest,
} from '@eds/content-model';

// The theme quality gate (docs/18 Phase 2, docs/07 section 9). Every check returns findings
// rather than throwing, so a report can list everything wrong with a theme at once. A theme
// passes when it has no findings of severity "error".

export interface Finding {
  severity: 'error' | 'warning';
  check: string;
  message: string;
  /** Where it was found: a page, section, palette, etc. */
  where?: string;
}

const err = (check: string, message: string, where?: string): Finding => ({
  severity: 'error',
  check,
  message,
  ...(where ? { where } : {}),
});

// Palette contrast ------------------------------------------------------------------------

export const MIN_BODY_CONTRAST = 7; // body text is held above AA so tinted surfaces still pass
export const MIN_UI_CONTRAST = 4.5;

export function checkPalette(palette: ColourPalette): Finding[] {
  const c = palette.colours;
  const findings: Finding[] = [];
  const need = (label: string, a: string, b: string, min: number) => {
    const ratio = contrastRatio(a, b);
    if (ratio < min)
      findings.push(
        err('palette-contrast', `${label} is ${ratio.toFixed(2)}:1; needs ${min}:1`, palette.key),
      );
  };
  for (const [name, bg] of [
    ['background', c.background],
    ['surface', c.surface],
  ] as const) {
    need(`Text on ${name}`, c.text, bg, MIN_BODY_CONTRAST);
    need(`Muted text on ${name}`, c.muted, bg, MIN_UI_CONTRAST);
    need(`Primary colour on ${name}`, c.primary, bg, MIN_UI_CONTRAST);
    need(`Accent colour on ${name}`, c.accent, bg, MIN_UI_CONTRAST);
  }
  need('Button text on primary', readableOn(c.primary), c.primary, MIN_UI_CONTRAST);
  need('Button text on accent', readableOn(c.accent), c.accent, MIN_UI_CONTRAST);
  return findings;
}

// Manifest ----------------------------------------------------------------------------------

export function checkManifest(manifest: ThemeManifest): Finding[] {
  const findings: Finding[] = [];
  for (const type of manifest.requiredSections) {
    if (!isSectionType(type) || !manifest.sections[type]) {
      findings.push(
        err(
          'required-sections',
          `The industry blueprint requires "${type}", which this theme does not support`,
        ),
      );
    }
  }
  if (manifest.palettes.length < 2)
    findings.push(err('palettes', 'A theme must offer at least two palettes'));
  for (const palette of manifest.palettes) findings.push(...checkPalette(palette));
  if (manifest.performance.maxJsBytes !== 0)
    findings.push(err('performance', 'Themes may not ship client JavaScript'));
  return findings;
}

// CSS ---------------------------------------------------------------------------------------

export function checkCss(css: string, maxBytes: number): Finding[] {
  const findings: Finding[] = [];
  const bytes = new TextEncoder().encode(css).length;
  if (bytes > maxBytes)
    findings.push(err('css-budget', `Stylesheet is ${bytes} bytes; the budget is ${maxBytes}`));
  if (/@import/i.test(css))
    findings.push(err('css-external', 'Stylesheets may not @import other files'));
  if (/url\s*\(/i.test(css))
    findings.push(err('css-external', 'Stylesheets may not load images or fonts with url()'));
  if (/https?:\/\//i.test(css))
    findings.push(err('css-external', 'Stylesheets may not reference external hosts'));
  if (/expression\s*\(|javascript:|(?<![\w-])behavior\s*:/i.test(css))
    findings.push(err('css-unsafe', 'Stylesheet uses an unsafe construct'));
  return findings;
}

/** A theme's own rules may animate only if they also switch the motion off for people who ask. */
export function checkMotion(themeCss: string): Finding[] {
  if (/transition|animation/i.test(themeCss) && !/prefers-reduced-motion/i.test(themeCss)) {
    return [err('motion', 'Motion must be switched off under prefers-reduced-motion')];
  }
  return [];
}

// Markup ------------------------------------------------------------------------------------

export function documentFor(body: string, title = 'Quality check'): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
}

const FORBIDDEN_TAGS = ['script', 'iframe', 'object', 'embed', 'base', 'meta'];

export function checkMarkup(body: string, where: string, limits: { maxImages: number }): Finding[] {
  const findings: Finding[] = [];
  const dom = new JSDOM(documentFor(body));
  const doc = dom.window.document;
  const add = (check: string, message: string) => findings.push(err(check, message, where));

  const h1s = doc.querySelectorAll('h1');
  if (h1s.length !== 1) add('headings', `Expected exactly one h1, found ${h1s.length}`);

  let previous = 0;
  for (const heading of doc.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const level = Number(heading.tagName.slice(1));
    if (previous !== 0 && level > previous + 1) {
      add(
        'headings',
        `Heading level jumps from h${previous} to h${level} ("${heading.textContent.trim().slice(0, 40)}")`,
      );
    }
    if (!heading.textContent.trim()) add('headings', `Empty h${level}`);
    previous = level;
  }

  for (const [selector, label] of [
    ['header', 'header'],
    ['main', 'main'],
    ['footer', 'footer'],
  ] as const) {
    // A header or footer inside a section or article is not a page landmark.
    const count = [...doc.querySelectorAll(selector)].filter(
      (el) => selector === 'main' || !el.closest('main, section, article'),
    ).length;
    if (count !== 1) add('landmarks', `Expected one ${label} landmark, found ${count}`);
  }
  const navs = [...doc.querySelectorAll('nav')];
  if (navs.some((nav) => !nav.getAttribute('aria-label')))
    add('landmarks', 'Every nav needs an aria-label');
  const firstLink = doc.querySelector('a');
  if (firstLink?.getAttribute('href') !== '#main')
    add('skip-link', 'The first link must skip to the main content');
  if (!doc.querySelector('main#main')) add('skip-link', 'The skip link needs a main#main target');

  for (const tag of FORBIDDEN_TAGS) {
    if (doc.body.querySelector(tag))
      add('unsafe-markup', `<${tag}> is not allowed in rendered sites`);
  }
  for (const element of doc.querySelectorAll('*')) {
    for (const attribute of element.getAttributeNames()) {
      if (attribute.startsWith('on'))
        add(
          'unsafe-markup',
          `Inline event handler "${attribute}" on <${element.tagName.toLowerCase()}>`,
        );
    }
  }

  const images = doc.querySelectorAll('img');
  if (images.length > limits.maxImages)
    add('image-budget', `${images.length} images; the budget is ${limits.maxImages}`);
  for (const image of images) {
    if (!image.hasAttribute('alt')) add('images', 'An image has no alt attribute');
    const src = image.getAttribute('src') ?? '';
    if (/^(https?:)?\/\//i.test(src) && !src.startsWith('/'))
      add('external-resources', `An image loads from another host: ${src}`);
  }
  // React hoists a same-origin image preload for an eager (above-the-fold) image. That is
  // the browser fetching a photograph the page already shows, so it is the one link we allow.
  for (const link of doc.querySelectorAll('link[href]')) {
    const href = link.getAttribute('href') ?? '';
    const isOwnImagePreload =
      link.getAttribute('rel') === 'preload' &&
      link.getAttribute('as') === 'image' &&
      href.startsWith('/') &&
      !href.startsWith('//');
    if (!isOwnImagePreload)
      add('external-resources', 'Rendered sites may not load extra resources');
  }
  if (doc.querySelector('source[src], video, audio'))
    add('external-resources', 'Rendered sites may not load extra resources');

  for (const anchor of doc.querySelectorAll('a')) {
    const href = anchor.getAttribute('href');
    if (!href || /^\s*javascript:/i.test(href))
      add('links', `Unsafe or empty link: "${href ?? ''}"`);
    if (!anchor.textContent.trim() && !anchor.getAttribute('aria-label'))
      add('links', `A link has no accessible name (${href ?? ''})`);
    if (
      anchor.getAttribute('target') === '_blank' &&
      !/noopener/.test(anchor.getAttribute('rel') ?? '')
    ) {
      add('links', 'A link opening a new tab has no rel="noopener"');
    }
  }

  for (const control of doc.querySelectorAll(
    'input:not([type=hidden]):not([type=submit]),textarea,select',
  )) {
    const id = control.getAttribute('id');
    const labelled =
      control.hasAttribute('aria-label') ||
      control.hasAttribute('aria-labelledby') ||
      (id !== null &&
        id !== '' &&
        [...doc.querySelectorAll('label')].some((label) => label.getAttribute('for') === id));
    if (!labelled)
      add('forms', `A form control (${control.getAttribute('name') ?? 'unnamed'}) has no label`);
  }
  for (const form of doc.querySelectorAll('form')) {
    const method = (form.getAttribute('method') ?? 'get').toLowerCase();
    if (method !== 'post') add('forms', 'Enquiry forms must use POST');
  }

  return findings;
}

/** All distinct ids must be unique within a page. */
export function checkUniqueIds(body: string, where: string): Finding[] {
  const doc = new JSDOM(documentFor(body)).window.document;
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const element of doc.querySelectorAll('[id]')) {
    const id = element.id;
    if (seen.has(id)) findings.push(err('ids', `Duplicate id "${id}"`, where));
    seen.add(id);
  }
  return findings;
}

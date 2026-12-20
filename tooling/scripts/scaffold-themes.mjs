// One-off generator for the first Essential themes (Phase 2). It writes each theme's package
// files from the table below and refuses to write a palette that fails WCAG AA, so the
// committed themes start from a passing state. Themes are ordinary packages after generation:
// edit them directly; re-running this script overwrites them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, readableOn } from '../../packages/content-model/src/colour.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'themes');

const pal = (key, name, [background, surface, text, muted, primary, accent, border]) => ({
  key, name, colours: { background, surface, text, muted, primary, accent, border },
});

const THEMES = [
  {
    key: 'retail-atelier', industry: 'retail_fashion', name: 'Atelier',
    description: 'A restrained, editorial look for fashion and accessories brands: generous space, serif headings and small capitals.',
    palettes: [
      pal('ivory', 'Ivory and ink', ['#faf8f5', '#f0ebe3', '#1c1a18', '#5a544d', '#1c1a18', '#8c5a2b', '#d9d2c7']),
      pal('midnight', 'Midnight', ['#14120f', '#201d19', '#f3efe8', '#c2baae', '#e8d9bd', '#d9a066', '#3a352e']),
    ],
    fonts: [['serif', 'Serif headings', 'Georgia, "Times New Roman", serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'none', shadow: 'none' },
    customisation: { headerStyles: ['centered', 'bar', 'minimal'], defaultHeaderStyle: 'centered', densities: ['spacious', 'comfortable'], buttonShapes: ['square', 'rounded'] },
    defaultVariants: { lookbook: 'staggered', hero: 'centered' },
    css: `
S h1,S h2,S h3{font-weight:400;letter-spacing:.02em}
S .eds-hero__title{font-size:clamp(2.4rem,6vw,4.2rem);line-height:1.05;text-transform:uppercase;letter-spacing:.08em}
S .eds-header{border-bottom:0}
S .eds-brand{text-transform:uppercase;letter-spacing:.28em;font-weight:400}
S .eds-nav a{text-transform:uppercase;letter-spacing:.14em;font-size:.8rem}
S .eds-btn{text-transform:uppercase;letter-spacing:.14em;font-size:.8rem;font-weight:500}
S .eds-card{border:0;background:transparent}
S .eds-card__body{padding-inline:0}
S .eds-banner{border:0}`,
  },
  {
    key: 'retail-market', industry: 'retail_fashion', name: 'Market',
    description: 'A bright, friendly shop front with rounded cards and prominent product tiles, suited to shops that sell a lot of different things.',
    palettes: [
      pal('market', 'Market orange', ['#ffffff', '#fff4e5', '#1f2937', '#4b5563', '#c2410c', '#0f766e', '#e5dccf']),
      pal('berry', 'Berry', ['#ffffff', '#fdf2f8', '#1f2937', '#4b5563', '#9d174d', '#1d4ed8', '#ecd6e2']),
    ],
    fonts: [['rounded', 'Friendly sans', '"Trebuchet MS", "Segoe UI", sans-serif', '"Trebuchet MS", "Segoe UI", sans-serif']],
    shape: { radius: 'large', shadow: 'soft' },
    customisation: { headerStyles: ['bar', 'centered'], buttonShapes: ['pill', 'rounded'], densities: ['comfortable', 'compact'] },
    defaultVariants: { featured_items: 'cards', item_grid: 'cards' },
    css: `
S h1,S h2,S h3{font-weight:800;letter-spacing:-.01em}
S .eds-header{box-shadow:0 2px 0 var(--eds-primary)}
S .eds-card{transition:transform .15s}
S .eds-card:hover{transform:translateY(-2px)}
S .eds-price{color:var(--eds-primary);font-size:1.1rem}
S .eds-btn{font-weight:700}
S .eds-banner{border-radius:0;border-width:0}
S .eds-eyebrow{background:var(--eds-surface);display:inline-block;padding:.2rem .7rem;border-radius:999px}
@media (prefers-reduced-motion:reduce){S .eds-card{transition:none}S .eds-card:hover{transform:none}}`,
  },
  {
    key: 'food-hearth', industry: 'restaurants_food', name: 'Hearth',
    description: 'A warm, serif-led theme for restaurants, bakeries and kitchens: menu-first, with an optional dark evening palette.',
    palettes: [
      pal('ember', 'Ember', ['#fffaf3', '#f6e9d7', '#2b1d14', '#5f4a3a', '#8b2e16', '#8a5a00', '#e3d2ba']),
      pal('charcoal', 'Charcoal', ['#181311', '#241c18', '#f6eee6', '#cdbfb1', '#f0a36b', '#e6c27a', '#3d322b']),
    ],
    fonts: [['classic', 'Classic serif', 'Georgia, Palatino, "Palatino Linotype", serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'small', shadow: 'none' },
    defaultVariants: { menu: 'columns', specials: 'cards' },
    css: `
S h1,S h2{font-weight:700}
S .eds-hero__title{font-size:clamp(2.3rem,5.5vw,3.8rem);line-height:1.1}
S .eds-menu__group h3{border-bottom-style:double;border-bottom-width:4px;font-size:1.5rem}
S .eds-eyebrow{font-style:italic;text-transform:none;letter-spacing:.02em;font-size:1rem}
S .eds-card{border-width:0 0 3px;border-style:solid;border-color:var(--eds-primary);background:var(--eds-surface)}
S .eds-banner{border-style:double;border-width:4px 0;border-color:var(--eds-primary)}`,
  },
  {
    key: 'food-fresh', industry: 'restaurants_food', name: 'Fresh',
    description: 'A light, leafy theme for cafes, juice bars, catering and quick-service food, with large photography and clear ordering calls to action.',
    palettes: [
      pal('leaf', 'Leaf', ['#ffffff', '#eef7ee', '#14231a', '#44564a', '#1b6b3a', '#b4470a', '#d4e6d6']),
      pal('citrus', 'Citrus', ['#fffdf5', '#fdf3d1', '#2a2410', '#5a5030', '#9a4a00', '#2b6b2b', '#ead9a0']),
    ],
    fonts: [['friendly', 'Friendly sans', '"Trebuchet MS", "Segoe UI", sans-serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'large', shadow: 'soft' },
    customisation: { buttonShapes: ['pill', 'rounded'] },
    defaultVariants: { menu: 'default', food_gallery: 'mosaic' },
    css: `
S h1,S h2,S h3{font-weight:800}
S .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
S .eds-card__media .eds-img{aspect-ratio:1/1}
S .eds-header{border-bottom:3px solid var(--eds-primary)}
S .eds-btn--primary{box-shadow:0 3px 0 rgb(0 0 0 / .18)}
S .eds-eyebrow{color:var(--eds-primary)}`,
  },
  {
    key: 'estate-landmark', industry: 'real_estate', name: 'Landmark',
    description: 'An authoritative, structured look for estate agents and developers: strong headings, clear property listings and an agent-led contact path.',
    palettes: [
      pal('navy', 'Navy and brass', ['#ffffff', '#f1f3f6', '#0f1b2d', '#475467', '#12284c', '#8a6100', '#d6dbe3']),
      pal('slate', 'Slate', ['#0e1726', '#17233a', '#eef2f8', '#b9c4d6', '#9cc2ff', '#f0c36a', '#2b3b57']),
    ],
    fonts: [['serif', 'Serif headings', 'Georgia, "Times New Roman", serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'small', shadow: 'soft' },
    customisation: { buttonShapes: ['square', 'rounded'] },
    defaultVariants: { property_grid: 'cards', agent_card: 'featured' },
    css: `
S h1,S h2,S h3{font-weight:700;letter-spacing:-.005em}
S .eds-header{border-bottom:4px solid var(--eds-primary)}
S .eds-nav a{font-weight:600;font-size:.95rem}
S .eds-eyebrow{border-left:4px solid var(--eds-accent);padding-left:.6rem}
S .eds-card{border-top:4px solid var(--eds-primary)}
S .eds-price{font-size:1.25rem;font-family:var(--eds-font-heading)}
S .eds-banner.eds-v-inverted{border:0}`,
  },
  {
    key: 'estate-haven', industry: 'real_estate', name: 'Haven',
    description: 'A warm, approachable theme for homes and lettings, with rounded property cards and a welcoming, family-friendly tone.',
    palettes: [
      pal('sage', 'Sage', ['#fdfcfa', '#eef3ee', '#1d2a24', '#4a5a52', '#2f6f5e', '#a3471f', '#d7e0d9']),
      pal('sand', 'Sand', ['#fffdf9', '#f6efe4', '#2a2118', '#5b4d3d', '#7a4a1d', '#1f5f8b', '#e5d8c3']),
    ],
    fonts: [['rounded', 'Friendly sans', '"Trebuchet MS", "Segoe UI", sans-serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'large', shadow: 'soft' },
    customisation: { buttonShapes: ['pill', 'rounded'], headerStyles: ['bar', 'centered'] },
    defaultVariants: { property_grid: 'cards', agent_card: 'cards' },
    css: `
S h1,S h2,S h3{font-weight:700}
S .eds-hero__title{font-size:clamp(2.2rem,5vw,3.5rem)}
S .eds-card{border-width:0;background:var(--eds-surface)}
S .eds-header{border-bottom:0;box-shadow:var(--eds-shadow)}
S .eds-eyebrow{color:var(--eds-primary)}
S .eds-btn{font-weight:700}`,
  },
  {
    key: 'services-counsel', industry: 'professional_services', name: 'Counsel',
    description: 'A formal, trust-building theme for law, accounting, consulting and advisory firms: serif headings, credentials and a considered pace.',
    palettes: [
      pal('plum', 'Plum and bronze', ['#ffffff', '#f5f4f0', '#1a1a1a', '#4d4d4d', '#43224f', '#7a5200', '#ddd9d0']),
      pal('navy', 'Navy', ['#ffffff', '#f2f4f8', '#111827', '#4b5563', '#1e3a5f', '#6b4a00', '#d8dde6']),
    ],
    fonts: [['serif', 'Serif headings', 'Georgia, "Times New Roman", serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'none', shadow: 'none' },
    customisation: { buttonShapes: ['square', 'rounded'] },
    defaultVariants: { service_list: 'list', team_profiles: 'cards' },
    css: `
S h1,S h2,S h3{font-weight:700}
S .eds-hero__title{font-size:clamp(2.2rem,5vw,3.4rem);line-height:1.12}
S .eds-head h2{padding-bottom:.4rem;border-bottom:2px solid var(--eds-accent);display:inline-block}
S .eds-header{border-bottom:1px solid var(--eds-text)}
S .eds-eyebrow{letter-spacing:.14em;font-size:.78rem}
S .eds-card{border-left:4px solid var(--eds-primary)}`,
  },
  {
    key: 'services-clarity', industry: 'professional_services', name: 'Clarity',
    description: 'A clean, modern theme for consultants, agencies and technical services: tidy grids, plain language and a strong call to action.',
    palettes: [
      pal('blue', 'Clear blue', ['#ffffff', '#f3f6fb', '#111827', '#475569', '#1d4ed8', '#0b7285', '#dbe3ef']),
      pal('graphite', 'Graphite', ['#ffffff', '#f4f4f5', '#18181b', '#52525b', '#0f172a', '#0f766e', '#e4e4e7']),
    ],
    fonts: [['modern', 'Modern sans', 'system-ui, "Segoe UI", sans-serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'medium', shadow: 'soft' },
    defaultVariants: { service_list: 'grid', portfolio: 'grid' },
    css: `
S h1,S h2,S h3{font-weight:700;letter-spacing:-.02em}
S .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
S .eds-header{border-bottom-color:transparent;box-shadow:0 1px 0 var(--eds-border)}
S .eds-eyebrow{background:var(--eds-surface);color:var(--eds-primary);display:inline-block;padding:.2rem .65rem;border-radius:999px}
S .eds-card{background:var(--eds-bg)}`,
  },
  {
    key: 'edu-campus', industry: 'schools_education', name: 'Campus',
    description: 'A lively, welcoming theme for nursery, primary and secondary schools and training centres, with admissions steps and notices up front.',
    palettes: [
      pal('blue', 'School blue', ['#ffffff', '#eef4ff', '#172033', '#475066', '#1e40af', '#b45309', '#d6e0f5']),
      pal('green', 'Meadow', ['#ffffff', '#eef7f0', '#13261b', '#445a4c', '#166534', '#9a3412', '#d2e6d8']),
    ],
    fonts: [['friendly', 'Friendly sans', '"Trebuchet MS", "Segoe UI", sans-serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'large', shadow: 'soft' },
    customisation: { buttonShapes: ['pill', 'rounded'] },
    defaultVariants: { programmes: 'cards', facilities: 'grid' },
    css: `
S h1,S h2,S h3{font-weight:800}
S .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
S .eds-header{border-bottom:4px solid var(--eds-accent)}
S .eds-card__number{background:var(--eds-accent);color:var(--eds-on-accent)}
S .eds-eyebrow{color:var(--eds-primary)}
S .eds-banner.eds-v-inverted{border:0}`,
  },
  {
    key: 'edu-scholar', industry: 'schools_education', name: 'Scholar',
    description: 'A traditional, dignified theme for established schools, colleges and academies: serif type, crest-friendly header and calm colour.',
    palettes: [
      pal('maroon', 'Maroon and blue', ['#fffdf8', '#f4efe3', '#231f1a', '#5a5247', '#7a1f2b', '#1f4e79', '#ddd3bd']),
      pal('forest', 'Forest', ['#fdfdf9', '#eef2ea', '#1c2419', '#4d5a48', '#1f5233', '#8a4b08', '#d5ddcc']),
    ],
    fonts: [['serif', 'Serif headings', 'Georgia, Palatino, "Palatino Linotype", serif', 'Georgia, "Times New Roman", serif']],
    shape: { radius: 'small', shadow: 'none' },
    customisation: { headerStyles: ['centered', 'bar'], defaultHeaderStyle: 'centered', buttonShapes: ['square', 'rounded'] },
    defaultVariants: { programmes: 'list', staff_directory: 'cards' },
    css: `
S h1,S h2,S h3{font-weight:700}
S .eds-header{border-bottom:3px double var(--eds-primary)}
S .eds-brand{letter-spacing:.04em}
S .eds-eyebrow{font-variant:small-caps;text-transform:none;letter-spacing:.1em;font-size:1rem}
S .eds-card{border-width:1px;border-color:var(--eds-primary)}
S .eds-head h2{font-size:clamp(1.6rem,3vw,2.2rem)}`,
  },
  {
    key: 'hospitality-retreat', industry: 'hotels_hospitality', name: 'Retreat',
    description: 'A calm, spacious theme for hotels, lodges and guesthouses: large imagery, quiet colour and room listings that lead to an enquiry.',
    palettes: [
      pal('stone', 'Stone and moss', ['#faf7f2', '#ece6da', '#26231f', '#5a5348', '#3d4a3a', '#8a5b2a', '#d9d1c1']),
      pal('evening', 'Evening', ['#16181a', '#212528', '#f1efe9', '#c3c0b6', '#cfd9c3', '#e2b87d', '#383d41']),
    ],
    fonts: [['serif', 'Serif headings', 'Georgia, "Times New Roman", serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'small', shadow: 'none' },
    customisation: { headerStyles: ['centered', 'bar', 'minimal'], defaultHeaderStyle: 'centered', densities: ['spacious', 'comfortable'], buttonShapes: ['square', 'rounded'] },
    defaultVariants: { room_list: 'cards', amenities: 'list', offers: 'banner' },
    css: `
S h1,S h2,S h3{font-weight:400;letter-spacing:.02em}
S .eds-hero__title{font-size:clamp(2.4rem,6vw,4rem);line-height:1.08}
S .eds-header{border-bottom:0}
S .eds-brand{letter-spacing:.2em;text-transform:uppercase;font-weight:400;font-size:1.15rem}
S .eds-nav a{letter-spacing:.1em;text-transform:uppercase;font-size:.8rem}
S .eds-btn{letter-spacing:.1em;text-transform:uppercase;font-size:.82rem;font-weight:500}
S .eds-card{border:0;background:var(--eds-surface)}`,
  },
  {
    key: 'hospitality-coast', industry: 'hotels_hospitality', name: 'Coast',
    description: 'A bright, airy theme for beach hotels, resorts and short-let apartments, with rounded cards and a cheerful, sunny feel.',
    palettes: [
      pal('sea', 'Sea', ['#ffffff', '#e9f6f9', '#0f2a35', '#3f5a66', '#0a6c85', '#b5470d', '#cfe5ea']),
      pal('sunset', 'Sunset', ['#fffdfb', '#fdeee6', '#2b1a14', '#5e443a', '#b3391b', '#1a5f7a', '#f0d5c8']),
    ],
    fonts: [['friendly', 'Friendly sans', '"Trebuchet MS", "Segoe UI", sans-serif', 'system-ui, "Segoe UI", sans-serif']],
    shape: { radius: 'large', shadow: 'soft' },
    customisation: { buttonShapes: ['pill', 'rounded'] },
    defaultVariants: { room_list: 'cards', amenities: 'grid', offers: 'cards' },
    css: `
S h1,S h2,S h3{font-weight:800}
S .eds-hero__title{font-size:clamp(2.3rem,6vw,3.8rem);line-height:1.06}
S .eds-header{border-bottom:0;box-shadow:var(--eds-shadow)}
S .eds-card{border-width:0;background:var(--eds-surface)}
S .eds-eyebrow{color:var(--eds-primary)}
S .eds-btn{font-weight:700}`,
  },
];

function checkPalette(theme, palette) {
  const c = palette.colours;
  const issues = [];
  const need = (label, a, b, min) => {
    const ratio = contrastRatio(a, b);
    if (ratio < min) issues.push(`${label} ${ratio.toFixed(2)} < ${min}`);
  };
  for (const bg of [c.background, c.surface]) {
    need(`text on ${bg}`, c.text, bg, 7);
    need(`muted on ${bg}`, c.muted, bg, 4.5);
    need(`primary on ${bg}`, c.primary, bg, 4.5);
    need(`accent on ${bg}`, c.accent, bg, 4.5);
  }
  need('on-primary', readableOn(c.primary), c.primary, 4.5);
  need('on-accent', readableOn(c.accent), c.accent, 4.5);
  need('border', c.border, c.background, 1.1);
  return issues.map((i) => `${theme.key}/${palette.key}: ${i}`);
}

const problems = THEMES.flatMap((t) => t.palettes.flatMap((p) => checkPalette(t, p)));
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const lit = (value) => JSON.stringify(value, null, 2).replace(/"([A-Za-z_][A-Za-z0-9_]*)":/g, '$1:').replace(/"/g, "'");

for (const t of THEMES) {
  const dir = join(root, t.key);
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), json({
    name: `@eds/theme-${t.key}`,
    version: '1.0.0',
    private: true,
    type: 'module',
    exports: { '.': './src/index.ts', './manifest': './src/manifest.ts' },
    scripts: { typecheck: 'tsc --noEmit -p tsconfig.json', lint: 'eslint .' },
    dependencies: { '@eds/content-model': '*', '@eds/theme-kit': '*' },
  }));
  writeFileSync(join(dir, 'tsconfig.json'), json({ extends: '../../tsconfig.base.json', compilerOptions: { jsx: 'react-jsx' }, include: ['src'] }));

  const manifestInput = {
    key: t.key,
    name: t.name,
    description: t.description,
    industry: t.industry,
    palettes: t.palettes,
    fontPairings: t.fonts.map(([key, name, heading, body]) => ({ key, name, heading, body })),
    shape: t.shape,
    ...(t.customisation ? { customisation: t.customisation } : {}),
    ...(t.defaultVariants ? { defaultVariants: t.defaultVariants } : {}),
  };
  writeFileSync(
    join(dir, 'src', 'manifest.ts'),
    `import { createManifest } from '@eds/content-model';\n\n` +
      `// Data only: this module must stay free of React so the catalogue, registry sync and seed\n` +
      `// tooling can read it without loading any renderer code.\n` +
      `export const manifest = createManifest(${lit(manifestInput)});\n`,
  );
  const css = t.css.trim().replaceAll('S ', `.eds-root[data-eds-theme="${t.key}"] `);
  writeFileSync(
    join(dir, 'src', 'index.ts'),
    `import { defineTheme } from '@eds/theme-kit';\nimport { manifest } from './manifest.ts';\n\n` +
      `// ${t.name}: variations on the base renderers via design tokens and the CSS below.\n` +
      `const css = String.raw\`\n${css}\n\`;\n\n` +
      `export const theme = defineTheme({ manifest, css });\nexport { manifest };\n`,
  );
}
console.log(`wrote ${THEMES.length} themes`);

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Hearth: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="food-hearth"] h1,.eds-root[data-eds-theme="food-hearth"] h2{font-weight:700}
.eds-root[data-eds-theme="food-hearth"] .eds-hero__title{font-size:clamp(2.3rem,5.5vw,3.8rem);line-height:1.1}
.eds-root[data-eds-theme="food-hearth"] .eds-menu__group h3{border-bottom-style:double;border-bottom-width:4px;font-size:1.5rem}
.eds-root[data-eds-theme="food-hearth"] .eds-eyebrow{font-style:italic;text-transform:none;letter-spacing:.02em;font-size:1rem}
.eds-root[data-eds-theme="food-hearth"] .eds-card{border-width:0 0 3px;border-style:solid;border-color:var(--eds-primary);background:var(--eds-surface)}
.eds-root[data-eds-theme="food-hearth"] .eds-banner{border-style:double;border-width:4px 0;border-color:var(--eds-primary)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

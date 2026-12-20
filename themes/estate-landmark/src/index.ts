import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Landmark: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="estate-landmark"] h1,.eds-root[data-eds-theme="estate-landmark"] h2,.eds-root[data-eds-theme="estate-landmark"] h3{font-weight:700;letter-spacing:-.005em}
.eds-root[data-eds-theme="estate-landmark"] .eds-header{border-bottom:4px solid var(--eds-primary)}
.eds-root[data-eds-theme="estate-landmark"] .eds-nav a{font-weight:600;font-size:.95rem}
.eds-root[data-eds-theme="estate-landmark"] .eds-eyebrow{border-left:4px solid var(--eds-accent);padding-left:.6rem}
.eds-root[data-eds-theme="estate-landmark"] .eds-card{border-top:4px solid var(--eds-primary)}
.eds-root[data-eds-theme="estate-landmark"] .eds-price{font-size:1.25rem;font-family:var(--eds-font-heading)}
.eds-root[data-eds-theme="estate-landmark"] .eds-banner.eds-v-inverted{border:0}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

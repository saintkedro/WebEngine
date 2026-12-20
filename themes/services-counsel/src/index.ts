import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Counsel: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="services-counsel"] h1,.eds-root[data-eds-theme="services-counsel"] h2,.eds-root[data-eds-theme="services-counsel"] h3{font-weight:700}
.eds-root[data-eds-theme="services-counsel"] .eds-hero__title{font-size:clamp(2.2rem,5vw,3.4rem);line-height:1.12}
.eds-root[data-eds-theme="services-counsel"] .eds-head h2{padding-bottom:.4rem;border-bottom:2px solid var(--eds-accent);display:inline-block}
.eds-root[data-eds-theme="services-counsel"] .eds-header{border-bottom:1px solid var(--eds-text)}
.eds-root[data-eds-theme="services-counsel"] .eds-eyebrow{letter-spacing:.14em;font-size:.78rem}
.eds-root[data-eds-theme="services-counsel"] .eds-card{border-left:4px solid var(--eds-primary)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

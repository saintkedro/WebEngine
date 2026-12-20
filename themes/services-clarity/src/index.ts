import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Clarity: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="services-clarity"] h1,.eds-root[data-eds-theme="services-clarity"] h2,.eds-root[data-eds-theme="services-clarity"] h3{font-weight:700;letter-spacing:-.02em}
.eds-root[data-eds-theme="services-clarity"] .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
.eds-root[data-eds-theme="services-clarity"] .eds-header{border-bottom-color:transparent;box-shadow:0 1px 0 var(--eds-border)}
.eds-root[data-eds-theme="services-clarity"] .eds-eyebrow{background:var(--eds-surface);color:var(--eds-primary);display:inline-block;padding:.2rem .65rem;border-radius:999px}
.eds-root[data-eds-theme="services-clarity"] .eds-card{background:var(--eds-bg)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

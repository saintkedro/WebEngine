import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Campus: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="edu-campus"] h1,.eds-root[data-eds-theme="edu-campus"] h2,.eds-root[data-eds-theme="edu-campus"] h3{font-weight:800}
.eds-root[data-eds-theme="edu-campus"] .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
.eds-root[data-eds-theme="edu-campus"] .eds-header{border-bottom:4px solid var(--eds-accent)}
.eds-root[data-eds-theme="edu-campus"] .eds-card__number{background:var(--eds-accent);color:var(--eds-on-accent)}
.eds-root[data-eds-theme="edu-campus"] .eds-eyebrow{color:var(--eds-primary)}
.eds-root[data-eds-theme="edu-campus"] .eds-banner.eds-v-inverted{border:0}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

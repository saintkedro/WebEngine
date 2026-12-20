import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Haven: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="estate-haven"] h1,.eds-root[data-eds-theme="estate-haven"] h2,.eds-root[data-eds-theme="estate-haven"] h3{font-weight:700}
.eds-root[data-eds-theme="estate-haven"] .eds-hero__title{font-size:clamp(2.2rem,5vw,3.5rem)}
.eds-root[data-eds-theme="estate-haven"] .eds-card{border-width:0;background:var(--eds-surface)}
.eds-root[data-eds-theme="estate-haven"] .eds-header{border-bottom:0;box-shadow:var(--eds-shadow)}
.eds-root[data-eds-theme="estate-haven"] .eds-eyebrow{color:var(--eds-primary)}
.eds-root[data-eds-theme="estate-haven"] .eds-btn{font-weight:700}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

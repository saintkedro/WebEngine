import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Coast: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="hospitality-coast"] h1,.eds-root[data-eds-theme="hospitality-coast"] h2,.eds-root[data-eds-theme="hospitality-coast"] h3{font-weight:800}
.eds-root[data-eds-theme="hospitality-coast"] .eds-hero__title{font-size:clamp(2.3rem,6vw,3.8rem);line-height:1.06}
.eds-root[data-eds-theme="hospitality-coast"] .eds-header{border-bottom:0;box-shadow:var(--eds-shadow)}
.eds-root[data-eds-theme="hospitality-coast"] .eds-card{border-width:0;background:var(--eds-surface)}
.eds-root[data-eds-theme="hospitality-coast"] .eds-eyebrow{color:var(--eds-primary)}
.eds-root[data-eds-theme="hospitality-coast"] .eds-btn{font-weight:700}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

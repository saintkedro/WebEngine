import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Fresh: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="food-fresh"] h1,.eds-root[data-eds-theme="food-fresh"] h2,.eds-root[data-eds-theme="food-fresh"] h3{font-weight:800}
.eds-root[data-eds-theme="food-fresh"] .eds-hero__title{font-size:clamp(2.2rem,5.5vw,3.6rem);line-height:1.08}
.eds-root[data-eds-theme="food-fresh"] .eds-card__media .eds-img{aspect-ratio:1/1}
.eds-root[data-eds-theme="food-fresh"] .eds-header{border-bottom:3px solid var(--eds-primary)}
.eds-root[data-eds-theme="food-fresh"] .eds-btn--primary{box-shadow:0 3px 0 rgb(0 0 0 / .18)}
.eds-root[data-eds-theme="food-fresh"] .eds-eyebrow{color:var(--eds-primary)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Retreat: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="hospitality-retreat"] h1,.eds-root[data-eds-theme="hospitality-retreat"] h2,.eds-root[data-eds-theme="hospitality-retreat"] h3{font-weight:400;letter-spacing:.02em}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-hero__title{font-size:clamp(2.4rem,6vw,4rem);line-height:1.08}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-header{border-bottom:0}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-brand{letter-spacing:.2em;text-transform:uppercase;font-weight:400;font-size:1.15rem}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-nav a{letter-spacing:.1em;text-transform:uppercase;font-size:.8rem}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-btn{letter-spacing:.1em;text-transform:uppercase;font-size:.82rem;font-weight:500}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-card{border:0;background:var(--eds-surface)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

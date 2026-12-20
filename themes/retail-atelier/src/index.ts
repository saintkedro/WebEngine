import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Atelier: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="retail-atelier"] h1,.eds-root[data-eds-theme="retail-atelier"] h2,.eds-root[data-eds-theme="retail-atelier"] h3{font-weight:400;letter-spacing:.02em}
.eds-root[data-eds-theme="retail-atelier"] .eds-hero__title{font-size:clamp(2.4rem,6vw,4.2rem);line-height:1.05;text-transform:uppercase;letter-spacing:.08em}
.eds-root[data-eds-theme="retail-atelier"] .eds-header{border-bottom:0}
.eds-root[data-eds-theme="retail-atelier"] .eds-brand{text-transform:uppercase;letter-spacing:.28em;font-weight:400}
.eds-root[data-eds-theme="retail-atelier"] .eds-nav a{text-transform:uppercase;letter-spacing:.14em;font-size:.8rem}
.eds-root[data-eds-theme="retail-atelier"] .eds-btn{text-transform:uppercase;letter-spacing:.14em;font-size:.8rem;font-weight:500}
.eds-root[data-eds-theme="retail-atelier"] .eds-card{border:0;background:transparent}
.eds-root[data-eds-theme="retail-atelier"] .eds-card__body{padding-inline:0}
.eds-root[data-eds-theme="retail-atelier"] .eds-banner{border:0}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

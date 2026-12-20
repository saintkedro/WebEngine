import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Scholar: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="edu-scholar"] h1,.eds-root[data-eds-theme="edu-scholar"] h2,.eds-root[data-eds-theme="edu-scholar"] h3{font-weight:700}
.eds-root[data-eds-theme="edu-scholar"] .eds-header{border-bottom:3px double var(--eds-primary)}
.eds-root[data-eds-theme="edu-scholar"] .eds-brand{letter-spacing:.04em}
.eds-root[data-eds-theme="edu-scholar"] .eds-eyebrow{font-variant:small-caps;text-transform:none;letter-spacing:.1em;font-size:1rem}
.eds-root[data-eds-theme="edu-scholar"] .eds-card{border-width:1px;border-color:var(--eds-primary)}
.eds-root[data-eds-theme="edu-scholar"] .eds-head h2{font-size:clamp(1.6rem,3vw,2.2rem)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

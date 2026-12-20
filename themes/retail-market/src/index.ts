import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Market: variations on the base renderers via design tokens and the CSS below.
const css = String.raw`
.eds-root[data-eds-theme="retail-market"] h1,.eds-root[data-eds-theme="retail-market"] h2,.eds-root[data-eds-theme="retail-market"] h3{font-weight:800;letter-spacing:-.01em}
.eds-root[data-eds-theme="retail-market"] .eds-header{box-shadow:0 2px 0 var(--eds-primary)}
.eds-root[data-eds-theme="retail-market"] .eds-card{transition:transform .15s}
.eds-root[data-eds-theme="retail-market"] .eds-card:hover{transform:translateY(-2px)}
.eds-root[data-eds-theme="retail-market"] .eds-price{color:var(--eds-primary);font-size:1.1rem}
.eds-root[data-eds-theme="retail-market"] .eds-btn{font-weight:700}
.eds-root[data-eds-theme="retail-market"] .eds-banner{border-radius:0;border-width:0}
.eds-root[data-eds-theme="retail-market"] .eds-eyebrow{background:var(--eds-surface);display:inline-block;padding:.2rem .7rem;border-radius:999px}
@media (prefers-reduced-motion:reduce){.eds-root[data-eds-theme="retail-market"] .eds-card{transition:none}.eds-root[data-eds-theme="retail-market"] .eds-card:hover{transform:none}}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

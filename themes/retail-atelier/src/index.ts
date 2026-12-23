import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Atelier: luxury fashion house & editorial lookbook — sharp zero-radius geometry, tracked
// uppercase typography, 3:4 portrait garment framing and gallery-clean product presentation.
const css = String.raw`
.eds-root[data-eds-theme="retail-atelier"] h1,
.eds-root[data-eds-theme="retail-atelier"] h2,
.eds-root[data-eds-theme="retail-atelier"] h3{font-weight:400;letter-spacing:.03em}
.eds-root[data-eds-theme="retail-atelier"] .eds-header{border-bottom:1px solid var(--eds-border)}
.eds-root[data-eds-theme="retail-atelier"] .eds-brand{
  text-transform:uppercase;letter-spacing:.28em;font-weight:400;font-size:1.2rem;
}
.eds-root[data-eds-theme="retail-atelier"] .eds-nav a{
  text-transform:uppercase;letter-spacing:.14em;font-size:.78rem;font-weight:500;
}
.eds-root[data-eds-theme="retail-atelier"] .eds-btn{
  text-transform:uppercase;letter-spacing:.14em;font-size:.78rem;font-weight:550;box-shadow:none;
}
.eds-root[data-eds-theme="retail-atelier"] .eds-btn--primary::after{content:""}
.eds-root[data-eds-theme="retail-atelier"] .eds-eyebrow{
  background:transparent;border:0;padding:0;border-radius:0;
  color:var(--eds-accent);letter-spacing:.2em;font-size:.74rem;
}
.eds-root[data-eds-theme="retail-atelier"] .eds-s-hero{background:var(--eds-bg)}
.eds-root[data-eds-theme="retail-atelier"] .eds-hero__title{
  font-size:clamp(2.4rem,6vw,4.25rem);line-height:1.05;text-transform:uppercase;letter-spacing:.08em;
}
.eds-root[data-eds-theme="retail-atelier"] .eds-hero__media .eds-img{box-shadow:none;border:1px solid var(--eds-border)}
.eds-root[data-eds-theme="retail-atelier"] .eds-card{border:0;background:transparent;box-shadow:none}
.eds-root[data-eds-theme="retail-atelier"] .eds-main>section:nth-of-type(even) .eds-card{background:transparent}
.eds-root[data-eds-theme="retail-atelier"] .eds-card__media .eds-img{aspect-ratio:3/4;border:1px solid var(--eds-border)}
.eds-root[data-eds-theme="retail-atelier"] .eds-card__body{padding-inline:0;padding-top:1rem}
.eds-root[data-eds-theme="retail-atelier"] .eds-banner{border-block:1px solid var(--eds-border);background:var(--eds-surface)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

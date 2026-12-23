import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Retreat: quiet architectural sanctuary — serene centered masthead, wide cinematic imagery,
// tracked small-caps navigation and calm tonal suite cards.
const css = String.raw`
.eds-root[data-eds-theme="hospitality-retreat"] h1,
.eds-root[data-eds-theme="hospitality-retreat"] h2,
.eds-root[data-eds-theme="hospitality-retreat"] h3{font-weight:400;letter-spacing:.01em}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-header{
  border-bottom:1px solid color-mix(in srgb,var(--eds-border) 80%,transparent);
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-brand{
  letter-spacing:.22em;text-transform:uppercase;font-weight:400;font-size:1.15rem;
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-nav a{
  letter-spacing:.12em;text-transform:uppercase;font-size:.78rem;font-weight:500;
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-btn{
  letter-spacing:.1em;text-transform:uppercase;font-size:.8rem;font-weight:550;box-shadow:none;
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-btn--primary::after{content:""}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-s-hero{background:var(--eds-bg)}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-hero__title{font-size:clamp(2.4rem,5.8vw,4.1rem);line-height:1.08}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-eyebrow{
  background:transparent;border:0;padding:0;border-radius:0;
  color:var(--eds-accent);letter-spacing:.18em;font-size:.76rem;
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-v-centered .eds-hero__media{width:min(100%,66rem);margin-top:1rem}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-v-centered .eds-hero__media .eds-img{
  aspect-ratio:21/10;border-radius:var(--eds-radius);
  box-shadow:none;border:1px solid var(--eds-border);
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-card{
  background:var(--eds-surface);border:1px solid var(--eds-border);box-shadow:none;
}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-main>section:nth-of-type(even) .eds-card{background:var(--eds-bg)}
.eds-root[data-eds-theme="hospitality-retreat"] .eds-head{margin-inline:auto;text-align:center}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Scholar: traditional academy & collegiate heritage — double-ruled centered masthead, dignified
// small-caps eyebrows, framed campus imagery and formal academic directories.
const css = String.raw`
.eds-root[data-eds-theme="edu-scholar"] h1,
.eds-root[data-eds-theme="edu-scholar"] h2,
.eds-root[data-eds-theme="edu-scholar"] h3{font-weight:700;letter-spacing:-.005em}
.eds-root[data-eds-theme="edu-scholar"] .eds-header{border-bottom:3px double var(--eds-primary)}
.eds-root[data-eds-theme="edu-scholar"] .eds-brand{letter-spacing:.05em}
.eds-root[data-eds-theme="edu-scholar"] .eds-eyebrow{
  background:transparent;border:0;padding:0;border-radius:0;
  font-variant:small-caps;text-transform:none;letter-spacing:.12em;font-size:1rem;color:var(--eds-accent);
}
.eds-root[data-eds-theme="edu-scholar"] .eds-hero__title{font-size:clamp(2.3rem,5.4vw,3.75rem);line-height:1.1}
.eds-root[data-eds-theme="edu-scholar"] .eds-v-centered .eds-hero__media{width:min(100%,62rem)}
.eds-root[data-eds-theme="edu-scholar"] .eds-hero__media .eds-img{
  border:1px solid var(--eds-primary);padding:.4rem;background:var(--eds-surface);box-shadow:none;
}
.eds-root[data-eds-theme="edu-scholar"] .eds-card{
  border:1px solid color-mix(in srgb,var(--eds-primary) 35%,var(--eds-border));box-shadow:none;
}
.eds-root[data-eds-theme="edu-scholar"] .eds-btn{box-shadow:none}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

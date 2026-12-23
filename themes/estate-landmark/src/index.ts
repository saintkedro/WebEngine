import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Landmark: luxury development & commercial estate agency — authoritative split hero, architectural
// top-ruled property cards, serif price callouts and featured horizontal advisor cards.
const css = String.raw`
.eds-root[data-eds-theme="estate-landmark"] h1,
.eds-root[data-eds-theme="estate-landmark"] h2,
.eds-root[data-eds-theme="estate-landmark"] h3{font-weight:700;letter-spacing:-.01em}
.eds-root[data-eds-theme="estate-landmark"] .eds-header{border-bottom:3px solid var(--eds-primary)}
.eds-root[data-eds-theme="estate-landmark"] .eds-nav a{font-weight:600;font-size:.94rem}
.eds-root[data-eds-theme="estate-landmark"] .eds-eyebrow{
  background:transparent;border:0;border-left:4px solid var(--eds-accent);
  border-radius:0;padding:.1rem 0 .1rem .65rem;color:var(--eds-accent);
}
.eds-root[data-eds-theme="estate-landmark"] .eds-hero__title{font-size:clamp(2.3rem,5.4vw,3.75rem);line-height:1.08}
@media (min-width:54rem){
  .eds-root[data-eds-theme="estate-landmark"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1fr 1fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="estate-landmark"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="estate-landmark"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="estate-landmark"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="estate-landmark"] .eds-card{border-top:4px solid var(--eds-primary)}
.eds-root[data-eds-theme="estate-landmark"] .eds-price{font-size:1.25rem;font-family:var(--eds-font-heading);color:var(--eds-primary)}
.eds-root[data-eds-theme="estate-landmark"] .eds-banner.eds-v-inverted{border:0}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

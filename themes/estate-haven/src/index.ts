import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Haven: warm residential sales & lettings — welcoming split hero, soft architectural cards,
// clear property spec pills and approachable advisor contact cards.
const css = String.raw`
.eds-root[data-eds-theme="estate-haven"] h1,
.eds-root[data-eds-theme="estate-haven"] h2,
.eds-root[data-eds-theme="estate-haven"] h3{font-weight:750;letter-spacing:-.02em}
.eds-root[data-eds-theme="estate-haven"] .eds-header{
  border-bottom:1px solid var(--eds-border);
  box-shadow:0 4px 18px -8px rgb(0 0 0 / .07);
}
.eds-root[data-eds-theme="estate-haven"] .eds-hero__title{font-size:clamp(2.25rem,5.2vw,3.6rem);line-height:1.08}
@media (min-width:54rem){
  .eds-root[data-eds-theme="estate-haven"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.02fr .98fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="estate-haven"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="estate-haven"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="estate-haven"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="estate-haven"] .eds-hero__media .eds-img{border-radius:1.5rem}
.eds-root[data-eds-theme="estate-haven"] .eds-card{border-radius:1.25rem}
.eds-root[data-eds-theme="estate-haven"] .eds-price{color:var(--eds-primary);font-size:1.18rem}
.eds-root[data-eds-theme="estate-haven"] .eds-btn{font-weight:700}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Market: high-converting modern storefront — energetic split hero, bold product cards with
// prominent price callouts and instant WhatsApp conversion buttons.
const css = String.raw`
.eds-root[data-eds-theme="retail-market"] h1,
.eds-root[data-eds-theme="retail-market"] h2,
.eds-root[data-eds-theme="retail-market"] h3{font-weight:800;letter-spacing:-.02em}
.eds-root[data-eds-theme="retail-market"] .eds-header{box-shadow:0 2px 0 var(--eds-primary)}
.eds-root[data-eds-theme="retail-market"] .eds-hero__title{font-size:clamp(2.25rem,5.4vw,3.7rem);line-height:1.06}
@media (min-width:54rem){
  .eds-root[data-eds-theme="retail-market"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="retail-market"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="retail-market"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="retail-market"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="retail-market"] .eds-price{color:var(--eds-primary);font-size:1.15rem}
.eds-root[data-eds-theme="retail-market"] .eds-btn{font-weight:700}
.eds-root[data-eds-theme="retail-market"] .eds-card__footer .eds-btn--secondary{
  background:var(--eds-primary);color:var(--eds-on-primary);border-color:var(--eds-primary);
}
@media (prefers-reduced-motion:no-preference){
  .eds-root[data-eds-theme="retail-market"] .eds-card{transition:transform .18s ease,box-shadow .18s ease}
  .eds-root[data-eds-theme="retail-market"] .eds-card:hover{transform:translateY(-3px)}
}
@media (prefers-reduced-motion:reduce){
  .eds-root[data-eds-theme="retail-market"] .eds-card{transition:none}
}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

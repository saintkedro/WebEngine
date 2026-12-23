import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Fresh: vibrant cafe, juice bar & fast-casual kitchen — energetic split hero, square 1:1 dish
// photography, tactile buttons and crisp menu cards.
const css = String.raw`
.eds-root[data-eds-theme="food-fresh"] h1,
.eds-root[data-eds-theme="food-fresh"] h2,
.eds-root[data-eds-theme="food-fresh"] h3{font-weight:800;letter-spacing:-.02em}
.eds-root[data-eds-theme="food-fresh"] .eds-header{border-bottom:2px solid var(--eds-primary)}
.eds-root[data-eds-theme="food-fresh"] .eds-hero__title{font-size:clamp(2.3rem,5.5vw,3.75rem);line-height:1.06}
@media (min-width:54rem){
  .eds-root[data-eds-theme="food-fresh"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="food-fresh"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="food-fresh"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="food-fresh"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="food-fresh"] .eds-hero__media .eds-img{
  border:3px solid var(--eds-bg);
  box-shadow:8px 8px 0 color-mix(in srgb,var(--eds-primary) 28%,var(--eds-border)),0 18px 36px -12px rgb(0 0 0 / .16);
}
.eds-root[data-eds-theme="food-fresh"] .eds-card__media .eds-img{aspect-ratio:1/1}
.eds-root[data-eds-theme="food-fresh"] .eds-btn--primary{
  box-shadow:0 3px 0 color-mix(in srgb,var(--eds-primary) 65%,#000);
}
.eds-root[data-eds-theme="food-fresh"] .eds-price{color:var(--eds-primary)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Coast: sunlit resort & boutique short-let hospitality — split coastal hero, pill navigation,
// soft elevated room cards and airy sea-breeze conversion banners.
const css = String.raw`
.eds-root[data-eds-theme="hospitality-coast"] h1,
.eds-root[data-eds-theme="hospitality-coast"] h2,
.eds-root[data-eds-theme="hospitality-coast"] h3{font-weight:800;letter-spacing:-.025em}
.eds-root[data-eds-theme="hospitality-coast"] .eds-header{
  border-bottom:1px solid color-mix(in srgb,var(--eds-primary) 14%,var(--eds-border));
  box-shadow:0 4px 20px -8px rgb(0 0 0 / .08);
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-nav a{
  padding:.42rem .85rem;border-radius:999px;border-bottom:0;
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-nav a:hover,
.eds-root[data-eds-theme="hospitality-coast"] .eds-nav a[aria-current=page]{
  background:var(--eds-tint);color:var(--eds-primary);
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-hero__title{font-size:clamp(2.35rem,5.6vw,3.85rem);line-height:1.06}
@media (min-width:54rem){
  .eds-root[data-eds-theme="hospitality-coast"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="hospitality-coast"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="hospitality-coast"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="hospitality-coast"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-hero__media .eds-img{
  border-radius:1.75rem;
  box-shadow:0 24px 48px -14px color-mix(in srgb,var(--eds-primary) 26%,rgb(0 0 0 / .2));
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-card{
  border-color:color-mix(in srgb,var(--eds-primary) 16%,var(--eds-border));
  border-radius:1.35rem;
}
.eds-root[data-eds-theme="hospitality-coast"] .eds-btn{font-weight:700}
.eds-root[data-eds-theme="hospitality-coast"] .eds-banner{
  background:linear-gradient(135deg,color-mix(in srgb,var(--eds-primary) 14%,var(--eds-surface)),var(--eds-surface));
}
@media (prefers-reduced-motion:no-preference){
  .eds-root[data-eds-theme="hospitality-coast"] .eds-card{transition:transform .22s ease,box-shadow .22s ease}
  .eds-root[data-eds-theme="hospitality-coast"] .eds-card:hover{transform:translateY(-4px)}
}
@media (prefers-reduced-motion:reduce){
  .eds-root[data-eds-theme="hospitality-coast"] .eds-card{transition:none}
}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

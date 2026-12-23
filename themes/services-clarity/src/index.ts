import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Clarity: modern B2B consultancy & technical practice — precision split hero, crisp top-accented
// service cards and structured high-trust consultation funnels.
const css = String.raw`
.eds-root[data-eds-theme="services-clarity"] h1,
.eds-root[data-eds-theme="services-clarity"] h2,
.eds-root[data-eds-theme="services-clarity"] h3{font-weight:750;letter-spacing:-.025em}
.eds-root[data-eds-theme="services-clarity"] .eds-header{
  border-bottom:1px solid var(--eds-border);
}
.eds-root[data-eds-theme="services-clarity"] .eds-hero__title{font-size:clamp(2.25rem,5.4vw,3.65rem);line-height:1.08}
@media (min-width:54rem){
  .eds-root[data-eds-theme="services-clarity"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.08fr .92fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="services-clarity"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="services-clarity"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="services-clarity"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="services-clarity"] .eds-card{
  background:var(--eds-bg);border-top:3px solid var(--eds-primary);
}
.eds-root[data-eds-theme="services-clarity"] .eds-person__photo .eds-img{border-radius:var(--eds-radius)}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

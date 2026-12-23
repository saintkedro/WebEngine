import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Campus: welcoming nursery, primary & secondary school — lively split hero, warm accent-badged
// admissions steps, friendly programme cards and clear parent enquiry calls to action.
const css = String.raw`
.eds-root[data-eds-theme="edu-campus"] h1,
.eds-root[data-eds-theme="edu-campus"] h2,
.eds-root[data-eds-theme="edu-campus"] h3{font-weight:800;letter-spacing:-.02em}
.eds-root[data-eds-theme="edu-campus"] .eds-header{border-bottom:3px solid var(--eds-accent)}
.eds-root[data-eds-theme="edu-campus"] .eds-hero__title{font-size:clamp(2.25rem,5.4vw,3.65rem);line-height:1.08}
@media (min-width:54rem){
  .eds-root[data-eds-theme="edu-campus"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="edu-campus"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="edu-campus"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="edu-campus"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="edu-campus"] .eds-hero__media .eds-img{border-radius:1.5rem}
.eds-root[data-eds-theme="edu-campus"] .eds-card__number,
.eds-root[data-eds-theme="edu-campus"] .eds-steps__item::before{
  background:var(--eds-accent);color:var(--eds-on-accent);
}
.eds-root[data-eds-theme="edu-campus"] .eds-banner.eds-v-inverted{border:0}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Counsel: prestigious legal, accounting & executive advisory — authoritative split hero, classic
// serif headings with accent rule and architectural left-bordered practice & credential cards.
const css = String.raw`
.eds-root[data-eds-theme="services-counsel"] h1,
.eds-root[data-eds-theme="services-counsel"] h2,
.eds-root[data-eds-theme="services-counsel"] h3{font-weight:700;letter-spacing:-.01em}
.eds-root[data-eds-theme="services-counsel"] .eds-header{border-bottom:2px solid var(--eds-primary)}
.eds-root[data-eds-theme="services-counsel"] .eds-eyebrow{
  background:transparent;border:0;border-left:3px solid var(--eds-accent);
  border-radius:0;padding:.1rem 0 .1rem .65rem;letter-spacing:.14em;font-size:.76rem;color:var(--eds-accent);
}
.eds-root[data-eds-theme="services-counsel"] .eds-hero__title{font-size:clamp(2.2rem,5vw,3.5rem);line-height:1.1}
@media (min-width:54rem){
  .eds-root[data-eds-theme="services-counsel"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__inner{
    grid-template-columns:1.1fr .9fr;text-align:left;justify-items:start;
  }
  .eds-root[data-eds-theme="services-counsel"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__lead{margin-inline:0}
  .eds-root[data-eds-theme="services-counsel"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-actions{justify-content:flex-start}
  .eds-root[data-eds-theme="services-counsel"] .eds-s-hero.eds-v-centered:not(.eds-no-image) .eds-hero__media .eds-img{aspect-ratio:4/3}
}
.eds-root[data-eds-theme="services-counsel"] .eds-hero__media .eds-img{box-shadow:none;border:1px solid var(--eds-border)}
.eds-root[data-eds-theme="services-counsel"] .eds-head h2{
  padding-bottom:.4rem;border-bottom:2px solid var(--eds-accent);display:inline-block;
}
.eds-root[data-eds-theme="services-counsel"] .eds-card{
  border-left:4px solid var(--eds-primary);box-shadow:none;
}
.eds-root[data-eds-theme="services-counsel"] .eds-person__photo .eds-img{border-radius:0}
.eds-root[data-eds-theme="services-counsel"] .eds-btn{box-shadow:none}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

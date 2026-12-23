import { defineTheme } from '@eds/theme-kit';
import { manifest } from './manifest.ts';

// Hearth: warm dining room & artisanal kitchen — classic double rules, italic serif flourishes,
// gastronomic two-column menu sheets and atmospheric warmth in both Ember and Charcoal palettes.
const css = String.raw`
.eds-root[data-eds-theme="food-hearth"] h1,
.eds-root[data-eds-theme="food-hearth"] h2{font-weight:700;letter-spacing:-.01em}
.eds-root[data-eds-theme="food-hearth"] .eds-header{
  border-bottom:3px double color-mix(in srgb,var(--eds-primary) 45%,var(--eds-border));
}
.eds-root[data-eds-theme="food-hearth"] .eds-hero__title{font-size:clamp(2.35rem,5.6vw,3.95rem);line-height:1.08}
.eds-root[data-eds-theme="food-hearth"] .eds-eyebrow{
  background:transparent;border:0;padding:0;border-radius:0;
  font-family:var(--eds-font-heading);font-style:italic;text-transform:none;
  letter-spacing:.02em;font-size:1.05rem;color:var(--eds-accent);
}
.eds-root[data-eds-theme="food-hearth"] .eds-v-centered .eds-hero__media{width:min(100%,62rem)}
.eds-root[data-eds-theme="food-hearth"] .eds-hero__media .eds-img{
  border:1px solid var(--eds-border);padding:.45rem;background:var(--eds-surface);
}
.eds-root[data-eds-theme="food-hearth"] .eds-menu__group{
  border-style:double;border-width:3px;border-color:color-mix(in srgb,var(--eds-primary) 35%,var(--eds-border));
}
.eds-root[data-eds-theme="food-hearth"] .eds-menu__group h3{
  border-bottom-style:double;border-bottom-width:3px;font-size:1.45rem;
}
.eds-root[data-eds-theme="food-hearth"] .eds-card{
  border-width:1px 1px 3px;border-style:solid;
  border-color:var(--eds-border) var(--eds-border) var(--eds-primary);
  box-shadow:none;
}
.eds-root[data-eds-theme="food-hearth"] .eds-banner{
  border-style:double;border-width:4px 0;border-color:var(--eds-primary);
}
`;

export const theme = defineTheme({ manifest, css });
export { manifest };

// The base stylesheet every theme builds on. It gives every section type a sound,
// accessible, high-converting responsive layout using only design tokens, so every
// theme starts from a polished modern standard and layers its own art direction on top.
//
// Rules for themes (docs/07):
// - colours come only from the --eds-* custom properties set on .eds-root;
// - no third-party fonts, images or scripts;
// - spacing scales with --eds-density, so customers can choose compact or spacious.

export const BASE_CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
body{margin:0}
.eds-root{
  --eds-gap:calc(var(--eds-density) * clamp(1.25rem,2.5vw,2rem));
  --eds-section-pad:calc(var(--eds-density) * clamp(3.25rem,6.5vw,5.75rem));
  --eds-tint:color-mix(in srgb,var(--eds-primary) 8%,var(--eds-bg));
  --eds-tint-strong:color-mix(in srgb,var(--eds-primary) 14%,var(--eds-surface));
  --eds-card-shadow:0 1px 2px rgb(0 0 0 / .04),0 8px 24px -6px rgb(0 0 0 / .07);
  min-height:100vh;display:flex;flex-direction:column;
  background:var(--eds-bg);color:var(--eds-text);
  font-family:var(--eds-font-body);font-size:1rem;line-height:1.65;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.eds-main{flex:1}
.eds-root img{max-width:100%}
.eds-root h1,.eds-root h2,.eds-root h3{
  font-family:var(--eds-font-heading);line-height:1.15;margin:0 0 .5em;
  color:var(--eds-text);letter-spacing:-.02em;text-wrap:balance;
}
.eds-root h1{font-size:clamp(2.25rem,5.2vw,3.65rem)}
.eds-root h2{font-size:clamp(1.65rem,3.6vw,2.5rem)}
.eds-root h3{font-size:clamp(1.12rem,1.8vw,1.3rem);line-height:1.28;letter-spacing:-.01em}
.eds-root p{margin:0 0 1em;text-wrap:pretty}
:where(.eds-root a){color:var(--eds-primary)}
.eds-root :focus-visible{outline:3px solid var(--eds-primary);outline-offset:3px}
.eds-container{width:min(100% - 2.5rem,76rem);margin-inline:auto}
.eds-sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.eds-skip{position:absolute;left:-999px;top:.5rem;z-index:60;padding:.75rem 1.1rem;border-radius:var(--eds-radius-button);background:var(--eds-primary);color:var(--eds-on-primary);font-weight:700;text-decoration:none}
.eds-skip:focus{left:.75rem}

/* Buttons and links */
.eds-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:.45rem;
  min-height:2.85rem;padding:.7rem 1.5rem;
  border:1.5px solid var(--eds-primary);border-radius:var(--eds-radius-button);
  font:inherit;font-size:.95rem;font-weight:650;text-decoration:none;cursor:pointer;line-height:1.2;
  white-space:nowrap;
}
.eds-btn--primary{
  background:var(--eds-primary);color:var(--eds-on-primary);
  box-shadow:0 1px 2px rgb(0 0 0 / .08),0 4px 12px color-mix(in srgb,var(--eds-primary) 24%,transparent);
}
.eds-btn--primary::after{content:"\2192";font-size:.92em;line-height:1;opacity:.88}
.eds-btn--secondary{background:color-mix(in srgb,var(--eds-bg) 85%,transparent);color:var(--eds-primary);border-color:color-mix(in srgb,var(--eds-primary) 42%,var(--eds-border))}
.eds-btn--secondary:hover{background:var(--eds-tint);border-color:var(--eds-primary)}
.eds-btn--primary:hover{filter:brightness(1.08)}
.eds-btn:disabled{cursor:not-allowed;opacity:.68;box-shadow:none}
@media (prefers-reduced-motion:no-preference){
  .eds-btn{transition:transform .16s ease,background-color .16s ease,border-color .16s ease,filter .16s ease,box-shadow .16s ease}
  .eds-btn:not(:disabled):active{transform:translateY(1px)}
}
.eds-actions{display:flex;flex-wrap:wrap;align-items:center;gap:.85rem;margin-top:1.6rem}
.eds-link{font-weight:600;text-underline-offset:.22em;text-decoration-thickness:1.5px}
.eds-link:hover{text-decoration-thickness:2.5px}

/* Sticky conversion header & navigation */
.eds-header{
  position:sticky;top:0;z-index:30;
  background:color-mix(in srgb,var(--eds-bg) 90%,transparent);
  backdrop-filter:saturate(160%) blur(12px);
  border-bottom:1px solid var(--eds-border);
}
.eds-header__inner{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;
  gap:.75rem 1.75rem;padding-block:calc(var(--eds-density) * .85rem);
}
.eds-brand{color:var(--eds-text)!important;font-family:var(--eds-font-heading);font-size:1.35rem;font-weight:750;letter-spacing:-.02em;text-decoration:none}
.eds-brand__logo{display:block;max-height:2.85rem;width:auto}
.eds-nav{margin-inline:auto}
.eds-nav ul{display:flex;flex-wrap:wrap;align-items:center;gap:.2rem 1.35rem;margin:0;padding:0;list-style:none}
.eds-nav a{
  display:inline-block;padding:.4rem .15rem;color:color-mix(in srgb,var(--eds-text) 84%,var(--eds-muted));
  text-decoration:none;font-size:.95rem;font-weight:550;border-bottom:2px solid transparent;
}
.eds-nav a:hover,.eds-nav a[aria-current=page]{color:var(--eds-text);border-bottom-color:var(--eds-primary);font-weight:650}
.eds-header__actions{display:flex;align-items:center;gap:.65rem}
.eds-header__actions .eds-btn{min-height:2.5rem;padding:.5rem 1.15rem;font-size:.9rem}
[data-header=centered] .eds-header__inner{flex-direction:column;justify-content:center;text-align:center;gap:.65rem}
[data-header=centered] .eds-nav{margin-inline:0}
[data-header=centered] .eds-nav ul{justify-content:center}
[data-header=minimal] .eds-header{border-bottom-color:transparent}
[data-header=minimal] .eds-nav a{font-size:.92rem}

/* Page title (inner pages that do not open with a hero) */
.eds-page-title{
  background:linear-gradient(180deg,var(--eds-surface),color-mix(in srgb,var(--eds-surface) 45%,var(--eds-bg)));
  padding-block:calc(var(--eds-density) * clamp(2.25rem,4.5vw,3.5rem));
  border-bottom:1px solid var(--eds-border);
}
.eds-page-title h1{margin:0;font-size:clamp(1.95rem,4.2vw,2.9rem)}
.eds-notice{border-bottom:2px dashed var(--eds-muted);background:var(--eds-surface);padding-block:.75rem;font-size:.95rem;color:var(--eds-text)}
.eds-notice p{margin:0 0 .25rem;font-weight:600}.eds-notice ul{margin:0;padding-left:1.25rem}

/* Section rhythm & headings */
.eds-section{padding-block:var(--eds-section-pad);position:relative}
.eds-main>section:nth-of-type(even){background:var(--eds-surface)}
.eds-head{max-width:46rem;margin-bottom:calc(var(--eds-density) * 2.25rem)}
.eds-head h2{margin-bottom:.35em}
.eds-intro{margin:0;font-size:clamp(1.02rem,1.5vw,1.15rem);color:var(--eds-muted);line-height:1.6}
.eds-eyebrow{
  display:inline-flex;align-items:center;gap:.45rem;
  margin:0 0 .9rem;padding:.28rem .8rem;
  border-radius:999px;background:var(--eds-tint);border:1px solid color-mix(in srgb,var(--eds-primary) 20%,var(--eds-border));
  color:var(--eds-primary);font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:.78rem;line-height:1.3;
}
.eds-note{color:var(--eds-muted);font-size:.95rem;margin-top:1.25rem}
.eds-empty{margin:0;padding:1.5rem;border:1.5px dashed var(--eds-border);border-radius:var(--eds-radius);background:var(--eds-surface);color:var(--eds-muted)}
.eds-prose{max-width:46rem;font-size:1.05rem}
.eds-s-rich_text.eds-v-narrow .eds-prose{margin-inline:auto}
.eds-prose h3{margin-top:1.6em}
.eds-prose ul,.eds-prose ol{padding-left:1.35rem}
.eds-checks{list-style:none;padding:0!important;margin:1.25rem 0;display:grid;gap:.65rem}
.eds-checks li{
  position:relative;padding:.65rem 1rem .65rem 2.5rem;
  background:var(--eds-surface);border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
  font-weight:550;
}
.eds-main>section:nth-of-type(even) .eds-checks li{background:var(--eds-bg)}
.eds-checks li::before{
  content:"\2713";position:absolute;left:.85rem;top:.68rem;
  display:inline-grid;place-items:center;width:1.25rem;height:1.25rem;border-radius:999px;
  background:var(--eds-primary);color:var(--eds-on-primary);font-size:.75rem;font-weight:800;
}

/* Media & responsive image framing */
.eds-img{display:block;width:100%;height:auto;object-fit:cover;border-radius:var(--eds-radius)}
.eds-img--placeholder{
  aspect-ratio:4/3;
  background:linear-gradient(135deg,var(--eds-surface) 0%,color-mix(in srgb,var(--eds-primary) 12%,var(--eds-surface)) 50%,var(--eds-border) 100%);
  border:1px solid var(--eds-border);
}
.eds-main>section:nth-of-type(even) .eds-img--placeholder{
  background:linear-gradient(135deg,var(--eds-bg) 0%,color-mix(in srgb,var(--eds-primary) 12%,var(--eds-bg)) 50%,var(--eds-border) 100%);
}

/* Hero & Landing Hero */
.eds-s-hero,.eds-s-landing_hero{
  padding-block:calc(var(--eds-density) * clamp(3.25rem,7.5vw,6.25rem));
  background:radial-gradient(circle at 85% 15%,var(--eds-tint),transparent 58%),var(--eds-bg);
  overflow:hidden;
}
.eds-hero__inner{display:grid;gap:calc(var(--eds-gap) * 1.35);align-items:center}
.eds-hero__title{margin-bottom:.42em}
.eds-hero__lead{font-size:clamp(1.06rem,1.8vw,1.25rem);color:var(--eds-muted);max-width:40rem;line-height:1.6}
.eds-hero__media{position:relative}
.eds-hero__media .eds-img{
  aspect-ratio:4/3;
  border-radius:calc(var(--eds-radius) * 1.25 + 4px);
  box-shadow:0 20px 45px -15px rgb(0 0 0 / .18),0 0 0 1px color-mix(in srgb,var(--eds-border) 75%,transparent);
}
.eds-v-centered .eds-hero__inner{text-align:center;justify-items:center}
.eds-v-centered .eds-hero__lead{margin-inline:auto}
.eds-v-centered .eds-actions{justify-content:center}
.eds-v-centered .eds-hero__media{width:min(100%,58rem);margin-top:.5rem}
.eds-v-centered .eds-hero__media .eds-img{aspect-ratio:16/10}
.eds-s-hero.eds-v-overlay{
  position:relative;min-height:clamp(26rem,62vh,38rem);display:flex;align-items:center;
  background:var(--eds-primary);color:var(--eds-on-primary);isolation:isolate;
}
.eds-s-hero.eds-v-overlay .eds-hero__title,.eds-s-hero.eds-v-overlay .eds-hero__lead{color:#fff}
.eds-s-hero.eds-v-overlay .eds-eyebrow{background:rgb(255 255 255 / .16);border-color:rgb(255 255 255 / .32);color:#fff}
.eds-hero__backdrop{position:absolute;inset:0;z-index:-1}
.eds-hero__backdrop .eds-img{height:100%;border-radius:0}
.eds-hero__backdrop::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,rgb(8 12 18 / .82) 0%,rgb(8 12 18 / .56) 55%,rgb(8 12 18 / .36) 100%)}
.eds-s-hero.eds-v-overlay .eds-btn--primary{background:#fff;color:#111;border-color:#fff}
.eds-s-hero.eds-v-overlay .eds-btn--secondary{background:rgb(255 255 255 / .12);color:#fff;border-color:rgb(255 255 255 / .7)}
.eds-s-hero.eds-v-overlay.eds-no-image .eds-hero__title,.eds-s-hero.eds-v-overlay.eds-no-image .eds-hero__lead,.eds-s-hero.eds-v-overlay.eds-no-image .eds-eyebrow{color:var(--eds-on-primary)}
@media (min-width:54rem){
  .eds-v-split:not(.eds-no-image) .eds-hero__inner{grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start}
  .eds-s-landing_hero:not(.eds-no-image) .eds-hero__inner{grid-template-columns:1.05fr .95fr;text-align:left;justify-items:start}
  .eds-s-landing_hero:not(.eds-no-image) .eds-actions{justify-content:flex-start}
}

/* Split story & property detail layouts */
.eds-split{display:grid;gap:calc(var(--eds-gap) * 1.4);align-items:center}
@media (min-width:52rem){.eds-split{grid-template-columns:1fr 1fr}.eds-v-image_right .eds-split__media{order:2}}
.eds-split__media .eds-img{
  aspect-ratio:4/3;
  border-radius:calc(var(--eds-radius) * 1.15 + 2px);
  box-shadow:var(--eds-card-shadow);
}
.eds-split__text h2{margin-top:0;margin-bottom:.5em}
.eds-split__text p{color:var(--eds-muted);font-size:1.05rem;line-height:1.7}
.eds-split__text .eds-price{color:var(--eds-primary);font-size:1.4rem;font-weight:750;margin-bottom:.65rem}
.eds-split__text .eds-btn{margin-top:.65rem}

/* Conversion Banners */
.eds-banner{
  background:linear-gradient(135deg,var(--eds-tint-strong),var(--eds-surface));
  border-block:1px solid var(--eds-border);
}
.eds-banner__inner{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;
  gap:var(--eds-gap);
}
.eds-banner__text{max-width:44rem}
.eds-banner__text h2{margin-bottom:.3em}
.eds-banner__text p{margin:0;color:var(--eds-muted);font-size:1.06rem}
.eds-banner .eds-actions{margin-top:0}
.eds-banner.eds-v-inverted{
  background:linear-gradient(135deg,var(--eds-primary),color-mix(in srgb,var(--eds-primary) 78%,#000));
  color:var(--eds-on-primary);border-color:transparent;
}
.eds-banner.eds-v-inverted h2,.eds-banner.eds-v-inverted p{color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted p{opacity:.9}
.eds-banner.eds-v-inverted .eds-btn--primary{background:var(--eds-on-primary);color:var(--eds-primary);border-color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted .eds-btn--secondary{background:transparent;color:var(--eds-on-primary);border-color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted :focus-visible{outline-color:var(--eds-on-primary)}
.eds-main>.eds-banner:nth-of-type(even){background:linear-gradient(135deg,var(--eds-tint-strong),var(--eds-surface))}
.eds-main>.eds-banner.eds-v-inverted:nth-of-type(even){background:linear-gradient(135deg,var(--eds-primary),color-mix(in srgb,var(--eds-primary) 78%,#000))}

/* Cards, Chips & Product/Room/Service Grids */
.eds-cards{display:grid;gap:var(--eds-gap);margin:0;padding:0;list-style:none}
.eds-cards--grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,18.5rem),1fr))}
.eds-cards--tiles{grid-template-columns:repeat(auto-fill,minmax(min(100%,14.5rem),1fr))}
.eds-cards--list{grid-template-columns:1fr}
.eds-card{
  display:flex;flex-direction:column;overflow:hidden;
  background:var(--eds-bg);border:1px solid var(--eds-border);
  border-radius:calc(var(--eds-radius) + 2px);
  box-shadow:var(--eds-shadow,var(--eds-card-shadow));
}
.eds-main>section:nth-of-type(even) .eds-card{background:var(--eds-bg)}
.eds-cards--list .eds-card{flex-direction:row;flex-wrap:wrap}
.eds-cards--list .eds-card__media{flex:0 0 min(100%,17rem)}
.eds-cards--list .eds-card__body{flex:1 1 18rem}
.eds-card__media{overflow:hidden;background:var(--eds-surface)}
.eds-card__media .eds-img{border-radius:0;aspect-ratio:4/3}
@media (prefers-reduced-motion:no-preference){
  .eds-card{transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
  .eds-card:hover{border-color:color-mix(in srgb,var(--eds-primary) 38%,var(--eds-border));box-shadow:0 12px 28px -8px rgb(0 0 0 / .12)}
  .eds-card__media .eds-img{transition:transform .35s ease}
  .eds-card:hover .eds-card__media .eds-img{transform:scale(1.03)}
}
.eds-card__body{
  display:flex;flex-direction:column;align-items:flex-start;gap:.35rem;
  padding:calc(var(--eds-density) * 1.35rem);flex:1;
}
.eds-card__title{margin:0 0 .15em;display:flex;gap:.6rem;align-items:baseline}
.eds-card__number{
  display:inline-grid;place-items:center;min-width:1.9rem;height:1.9rem;
  border-radius:999px;background:var(--eds-primary);color:var(--eds-on-primary);font-size:.9rem;font-weight:700;
}
.eds-card__text{margin:0 0 .45em;color:var(--eds-muted);font-size:.97rem;line-height:1.6}
.eds-card__chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:.15rem 0 .4rem}
.eds-chip{
  display:inline-flex;align-items:center;padding:.18rem .6rem;
  border-radius:999px;background:var(--eds-surface);border:1px solid var(--eds-border);
  color:var(--eds-muted);font-size:.8rem;font-weight:550;line-height:1.3;
}
.eds-card__footer{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;
  width:100%;margin-top:auto;padding-top:.85rem;border-top:1px solid color-mix(in srgb,var(--eds-border) 70%,transparent);
}
.eds-card__footer .eds-btn{min-height:2.4rem;padding:.45rem 1.05rem;font-size:.88rem}
.eds-card__footer>.eds-btn:only-child{width:100%;justify-content:center}
.eds-price{margin:0;font-weight:750;font-size:1.08rem;color:var(--eds-text);font-family:var(--eds-font-heading)}
.eds-badge{
  display:inline-block;margin:0 0 .25rem;padding:.18rem .65rem;
  background:var(--eds-tint);border:1px solid color-mix(in srgb,var(--eds-primary) 26%,var(--eds-border));
  border-radius:999px;color:var(--eds-primary);font-size:.76rem;font-weight:700;letter-spacing:.03em;text-transform:uppercase;
}
.eds-meta{margin:0 0 1em;padding-left:1.1rem;color:var(--eds-muted)}

/* Catalogue rows, menus & category tabs */
.eds-rows{list-style:none;margin:0;padding:0;display:grid;gap:1.15rem}
.eds-row{padding-bottom:1rem;border-bottom:1px solid color-mix(in srgb,var(--eds-border) 75%,transparent)}
.eds-row:last-child{border-bottom:0;padding-bottom:0}
.eds-row__head{display:flex;align-items:baseline;gap:.65rem;font-weight:700}
.eds-row__name{font-family:var(--eds-font-heading);font-size:1.08rem}
.eds-row__dots{flex:1;border-bottom:1px dotted color-mix(in srgb,var(--eds-muted) 55%,transparent);min-width:1.5rem}
.eds-row .eds-price{margin:0;color:var(--eds-primary)}
.eds-row__text{margin:.3rem 0 0;color:var(--eds-muted);font-size:.95rem}
.eds-row .eds-card__chips{margin:.4rem 0 0}
.eds-menu{display:grid;gap:calc(var(--eds-density) * 2.25rem)}
.eds-menu__group{
  padding:calc(var(--eds-density) * 1.5rem);
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
}
.eds-menu__group h3{margin-bottom:1.1rem;padding-bottom:.55rem;border-bottom:2px solid var(--eds-primary);font-size:1.3rem}
@media (min-width:54rem){.eds-s-menu.eds-v-columns .eds-menu{grid-template-columns:1fr 1fr}}
.eds-tabs ul{display:flex;flex-wrap:wrap;gap:.55rem;margin:0 0 calc(var(--eds-density) * 2rem);padding:0;list-style:none}
.eds-tabs a{
  display:inline-block;padding:.5rem 1.15rem;
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:999px;
  color:var(--eds-text);text-decoration:none;font-weight:650;font-size:.92rem;
}
.eds-tabs a:hover{background:var(--eds-primary);border-color:var(--eds-primary);color:var(--eds-on-primary)}
.eds-category{margin-top:calc(var(--eds-density) * 2.5rem);scroll-margin-top:5rem}
.eds-category h3{margin-bottom:1rem;font-size:1.4rem}

/* People, agents & leadership */
.eds-people{display:grid;gap:var(--eds-gap);margin:0;padding:0;list-style:none}
.eds-people--cards{grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))}
.eds-person{
  display:flex;flex-direction:column;gap:1rem;
  padding:calc(var(--eds-density) * 1.35rem);
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
  box-shadow:var(--eds-shadow,var(--eds-card-shadow));
}
.eds-person__photo{width:6.5rem}
.eds-person__photo .eds-img{aspect-ratio:1;border-radius:999px;border:2px solid var(--eds-border)}
.eds-person__text h3{margin-bottom:.15em}
.eds-person__role{margin:0 0 .55em;color:var(--eds-primary);font-weight:650;font-size:.9rem}
.eds-person__text p:last-child{margin-bottom:0}
.eds-person__contact{
  display:flex;flex-wrap:wrap;gap:.45rem;margin:.75rem 0 0;padding-top:.75rem;
  border-top:1px solid var(--eds-border);
}
.eds-person__contact .eds-link{
  display:inline-block;padding:.28rem .7rem;border-radius:999px;
  background:var(--eds-tint);text-decoration:none;font-size:.85rem;font-weight:650;
}
.eds-person__contact .eds-link:hover{background:var(--eds-primary);color:var(--eds-on-primary)}
.eds-people--compact .eds-person{flex-direction:row;align-items:center}
.eds-people--compact .eds-person__photo{width:4.75rem;flex:none}
.eds-s-agent_card.eds-v-featured .eds-person{flex-direction:row;flex-wrap:wrap;align-items:center;gap:1.5rem}
.eds-s-agent_card.eds-v-featured .eds-person__photo{width:7.5rem;flex:none}
.eds-s-agent_card.eds-v-featured .eds-person__text{flex:1 1 14rem}

/* Galleries & lookbooks */
.eds-gallery{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15.5rem),1fr));
  gap:calc(var(--eds-gap) * .75);margin:0;padding:0;list-style:none;
}
.eds-gallery figure{
  margin:0;overflow:hidden;background:var(--eds-bg);
  border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
}
.eds-gallery figcaption{padding:.65rem .85rem;color:var(--eds-muted);font-size:.88rem}
.eds-gallery .eds-img{aspect-ratio:4/3;border-radius:0}
@media (min-width:48rem){
  .eds-v-mosaic .eds-gallery{grid-auto-flow:dense}
  .eds-v-mosaic .eds-gallery__item:nth-child(5n+1){grid-column:span 2}
  .eds-v-mosaic .eds-gallery__item:nth-child(5n+1) .eds-img{aspect-ratio:16/9}
  .eds-v-staggered .eds-gallery__item:nth-child(even){margin-top:1.75rem}
}
.eds-v-staggered .eds-gallery .eds-img{aspect-ratio:3/4}

/* Quotes, FAQ accordions, numbered steps, notices, credentials */
.eds-quotes{display:grid;gap:var(--eds-gap);grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr));margin:0;padding:0;list-style:none}
.eds-v-single .eds-quotes{grid-template-columns:1fr;max-width:46rem}
.eds-quote{margin:0;padding:calc(var(--eds-density) * 1.5rem);background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:var(--eds-radius);box-shadow:var(--eds-card-shadow)}
.eds-quote blockquote{margin:0 0 1rem;font-size:1.08rem}
.eds-quote figcaption{display:flex;flex-direction:column;color:var(--eds-muted);font-size:.92rem}
.eds-quote figcaption strong{color:var(--eds-text)}
.eds-faq{max-width:48rem;display:grid;gap:.75rem}
.eds-faq__item{
  background:var(--eds-bg);border:1px solid var(--eds-border);
  border-radius:calc(var(--eds-radius) + 2px);padding:0 1.25rem;
}
.eds-faq__item summary{
  display:flex;align-items:center;justify-content:space-between;gap:1rem;
  cursor:pointer;padding:1.05rem 0;font-weight:650;font-family:var(--eds-font-heading);list-style:none;
}
.eds-faq__item summary::-webkit-details-marker{display:none}
.eds-faq__item summary::after{content:"+";font-size:1.3rem;font-weight:500;color:var(--eds-primary);line-height:1}
.eds-faq__item[open] summary::after{content:"\2212"}
.eds-faq__item p{margin:0 0 1.1rem;color:var(--eds-muted)}
.eds-steps{counter-reset:step;display:grid;gap:1.25rem;margin:0 0 1.5rem;padding:0;list-style:none;max-width:48rem}
.eds-steps__item{
  counter-increment:step;position:relative;
  padding:1.15rem 1.25rem 1.15rem 4.1rem;
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
}
.eds-steps__item::before{
  content:counter(step);position:absolute;left:1.1rem;top:1.1rem;
  display:grid;place-items:center;width:2.25rem;height:2.25rem;
  border-radius:999px;background:var(--eds-primary);color:var(--eds-on-primary);font-weight:750;
}
.eds-steps__item h3{margin-bottom:.2em}.eds-steps__item p{margin:0;color:var(--eds-muted)}
.eds-notices,.eds-credentials{list-style:none;margin:0;padding:0;display:grid;gap:1rem;max-width:48rem}
.eds-notices__item{
  padding:1.1rem 1.25rem;background:var(--eds-bg);
  border:1px solid var(--eds-border);border-left:4px solid var(--eds-accent);border-radius:var(--eds-radius);
}
.eds-notices__item h3,.eds-notices__item p{margin-bottom:.2em}
.eds-notices__item p:last-child{margin-bottom:0;color:var(--eds-muted)}
.eds-date{margin:0 0 .25rem;font-weight:700;font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;color:var(--eds-accent)}
.eds-credentials li{
  display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem 1rem;
  padding:1rem 1.25rem;background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:var(--eds-radius);
}
.eds-credentials span{color:var(--eds-muted)}

/* Contact action tiles, opening hours & social links */
.eds-contact{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:1rem;margin:0}
.eds-contact__row{
  display:grid;gap:.25rem;padding:1.15rem 1.25rem;
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:calc(var(--eds-radius) + 2px);
  box-shadow:var(--eds-card-shadow);
}
.eds-contact dt{font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--eds-muted)}
.eds-contact dd{margin:0;font-weight:600;font-size:1.02rem}
.eds-contact address{font-style:normal}
.eds-hours{
  border-collapse:collapse;width:min(100%,32rem);
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:var(--eds-radius);overflow:hidden;
}
.eds-hours th,.eds-hours td{padding:.7rem 1rem;border-bottom:1px solid var(--eds-border);text-align:left}
.eds-hours tr:last-child th,.eds-hours tr:last-child td{border-bottom:0}
.eds-hours th{font-weight:650;padding-right:1.5rem}
.eds-hours td{color:var(--eds-muted)}
.eds-social{display:flex;flex-wrap:wrap;gap:.65rem;margin:0;padding:0;list-style:none}
.eds-social .eds-link{
  display:inline-flex;align-items:center;padding:.5rem 1.1rem;
  background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:999px;text-decoration:none;
}
.eds-social .eds-link:hover{border-color:var(--eds-primary);background:var(--eds-tint)}

/* High-trust enquiry forms */
.eds-form-wrap{max-width:44rem}
.eds-form{
  padding:calc(var(--eds-density) * clamp(1.35rem,3vw,2.1rem));
  background:var(--eds-bg);border:1px solid var(--eds-border);
  border-radius:calc(var(--eds-radius) + 4px);
  box-shadow:var(--eds-shadow,var(--eds-card-shadow));
}
.eds-form fieldset{border:0;margin:0;padding:0;min-width:0}
.eds-form__grid{display:grid;gap:1.1rem}
@media (min-width:38rem){
  .eds-form__grid{grid-template-columns:1fr 1fr}
  .eds-field--wide{grid-column:1 / -1}
}
.eds-field label{display:block;margin-bottom:.35rem;font-weight:650;font-size:.93rem}
.eds-required{font-weight:400;color:var(--eds-muted);font-size:.85rem}
.eds-field input,.eds-field textarea{
  display:block;width:100%;padding:.72rem .85rem;
  border:1.5px solid var(--eds-border);border-radius:calc(var(--eds-radius) / 1.5 + 4px);
  background:var(--eds-bg);color:var(--eds-text);font:inherit;
}
.eds-field input:focus,.eds-field textarea:focus{border-color:var(--eds-primary);outline:2px solid color-mix(in srgb,var(--eds-primary) 28%,transparent);outline-offset:1px}
.eds-consent{margin:1rem 0;color:var(--eds-muted);font-size:.88rem}
.eds-form__submit{margin-top:.25rem;min-width:13rem}
.eds-form-note{
  margin:1rem 0 0;padding:.65rem .9rem;
  background:var(--eds-tint);border:1px solid color-mix(in srgb,var(--eds-primary) 25%,var(--eds-border));
  border-radius:calc(var(--eds-radius) / 1.5 + 4px);color:var(--eds-muted);font-size:.88rem;
}

/* Multi-column conversion footer */
.eds-footer{
  background:var(--eds-surface);border-top:1px solid var(--eds-border);
  padding-block:calc(var(--eds-density) * 3rem) 1.5rem;margin-top:auto;
}
.eds-footer__inner{display:grid;gap:calc(var(--eds-gap) * 1.25)}
@media (min-width:48rem){.eds-footer__inner{grid-template-columns:1.4fr 1fr 1.1fr}}
.eds-footer p{margin:0 0 .4rem}
.eds-footer__name{font-family:var(--eds-font-heading);font-weight:750;font-size:1.25rem;letter-spacing:-.01em}
.eds-footer__tagline,.eds-footer__address{color:var(--eds-muted);font-size:.95rem;max-width:24rem}
.eds-footer__heading{
  margin:0 0 .65rem!important;font-size:.78rem;font-weight:750;
  text-transform:uppercase;letter-spacing:.08em;color:var(--eds-muted);
}
.eds-footer__nav ul{margin:0;padding:0;list-style:none;display:grid;gap:.35rem}
.eds-footer__nav a{color:var(--eds-text);text-decoration:none;font-size:.95rem}
.eds-footer__nav a:hover{color:var(--eds-primary);text-decoration:underline}
.eds-footer__cta{margin-top:.85rem}
.eds-footer__cta .eds-btn{min-height:2.4rem;padding:.45rem 1.05rem;font-size:.88rem}
.eds-footer__legal{
  margin-top:2rem;padding-top:1.1rem;border-top:1px solid var(--eds-border);
  color:var(--eds-muted);font-size:.88rem;
}
.eds-footer__legal p{margin:0}

@media (forced-colors:active){.eds-btn,.eds-card,.eds-quote,.eds-form{border:1px solid CanvasText}}
`;

// The base stylesheet every theme builds on. It gives every section type a sound,
// accessible, responsive layout using only design tokens, so a theme that sets its
// tokens already looks coherent and then adds its own character on top.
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
  --eds-gap:calc(var(--eds-density) * 1.5rem);
  --eds-section-pad:calc(var(--eds-density) * clamp(2.5rem,6vw,5rem));
  min-height:100vh;display:flex;flex-direction:column;
  background:var(--eds-bg);color:var(--eds-text);
  font-family:var(--eds-font-body);font-size:1rem;line-height:1.65;
}
.eds-main{flex:1}
.eds-root img{max-width:100%}
.eds-root h1,.eds-root h2,.eds-root h3{font-family:var(--eds-font-heading);line-height:1.2;margin:0 0 .5em;color:var(--eds-text)}
.eds-root h1{font-size:clamp(2rem,5vw,3.25rem)}
.eds-root h2{font-size:clamp(1.5rem,3.5vw,2.25rem)}
.eds-root h3{font-size:1.2rem}
.eds-root p{margin:0 0 1em}
:where(.eds-root a){color:var(--eds-primary)}
.eds-root :focus-visible{outline:3px solid var(--eds-primary);outline-offset:3px}
.eds-container{width:min(100% - 2rem,72rem);margin-inline:auto}
.eds-sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.eds-skip{position:absolute;left:-999px;top:0;z-index:20;padding:.75rem 1rem;background:var(--eds-primary);color:var(--eds-on-primary)}
.eds-skip:focus{left:0}

/* Buttons and links */
.eds-btn{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:.65rem 1.4rem;border:2px solid var(--eds-primary);border-radius:var(--eds-radius-button);font:inherit;font-weight:600;text-decoration:none;cursor:pointer;line-height:1.2}
.eds-btn--primary{background:var(--eds-primary);color:var(--eds-on-primary)}
.eds-btn--secondary{background:transparent;color:var(--eds-primary)}
.eds-btn:hover{filter:brightness(1.08)}
.eds-btn:disabled{cursor:not-allowed;opacity:.7}
.eds-actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.25rem}
.eds-link{font-weight:600}

/* Header and navigation */
.eds-header{background:var(--eds-bg);border-bottom:1px solid var(--eds-border)}
.eds-header__inner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem 1.5rem;padding-block:calc(var(--eds-density) * .9rem)}
.eds-brand{color:var(--eds-text)!important;font-family:var(--eds-font-heading);font-size:1.35rem;font-weight:700;text-decoration:none}
.eds-brand__logo{display:block;max-height:3rem;width:auto}
.eds-nav ul{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;margin:0;padding:0;list-style:none}
.eds-nav a{display:inline-block;padding:.4rem 0;color:var(--eds-text);text-decoration:none;font-weight:500;border-bottom:2px solid transparent}
.eds-nav a:hover,.eds-nav a[aria-current=page]{border-bottom-color:var(--eds-primary)}
[data-header=centered] .eds-header__inner{flex-direction:column;justify-content:center;text-align:center}
[data-header=centered] .eds-nav ul{justify-content:center}
[data-header=minimal] .eds-header{border-bottom:0}
[data-header=minimal] .eds-nav a{font-size:.95rem}

/* Page title (pages that do not open with a hero) */
.eds-page-title{background:var(--eds-surface);padding-block:calc(var(--eds-density) * 2.5rem);border-bottom:1px solid var(--eds-border)}
.eds-page-title h1{margin:0}
.eds-notice{border-bottom:2px dashed var(--eds-muted);background:var(--eds-surface);padding-block:.75rem;font-size:.95rem;color:var(--eds-text)}
.eds-notice p{margin:0 0 .25rem;font-weight:600}.eds-notice ul{margin:0;padding-left:1.25rem}

/* Sections */
.eds-section{padding-block:var(--eds-section-pad)}
.eds-main>section:nth-of-type(even){background:var(--eds-surface)}
.eds-head{max-width:42rem;margin-bottom:calc(var(--eds-density) * 2rem)}
.eds-intro{font-size:1.1rem;color:var(--eds-muted)}
.eds-eyebrow{margin:0 0 .75rem;color:var(--eds-accent);font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.85rem}
.eds-note{color:var(--eds-muted);font-size:.95rem}
.eds-empty{margin:0;padding:1.25rem;border:2px dashed var(--eds-muted);border-radius:var(--eds-radius);color:var(--eds-muted)}
.eds-prose{max-width:44rem}
.eds-s-rich_text.eds-v-narrow .eds-prose{margin-inline:auto}
.eds-prose h3{margin-top:1.5em}
.eds-prose ul,.eds-prose ol{padding-left:1.25rem}
.eds-checks{list-style:none;padding:0!important}
.eds-checks li{position:relative;padding-left:1.75rem;margin-bottom:.5rem}
.eds-checks li::before{content:"\2713";position:absolute;left:0;color:var(--eds-accent);font-weight:700}

/* Images */
.eds-img{display:block;width:100%;height:auto;object-fit:cover;border-radius:var(--eds-radius)}
.eds-img--placeholder{aspect-ratio:4/3;background:linear-gradient(135deg,var(--eds-surface),var(--eds-border));border:1px solid var(--eds-border)}
.eds-main>section:nth-of-type(even) .eds-img--placeholder{background:linear-gradient(135deg,var(--eds-bg),var(--eds-border))}

/* Hero */
.eds-s-hero,.eds-s-landing_hero{padding-block:calc(var(--eds-density) * clamp(3rem,9vw,7rem))}
.eds-hero__inner{display:grid;gap:var(--eds-gap);align-items:center}
.eds-hero__title{margin-bottom:.4em}
.eds-hero__lead{font-size:clamp(1.05rem,2vw,1.3rem);color:var(--eds-muted);max-width:40rem}
.eds-v-centered .eds-hero__inner{text-align:center;justify-items:center}
.eds-v-centered .eds-hero__lead{margin-inline:auto}
.eds-v-centered .eds-actions{justify-content:center}
.eds-v-centered .eds-hero__media{width:min(100%,48rem)}
.eds-hero__media .eds-img{aspect-ratio:4/3}
.eds-s-hero.eds-v-overlay{position:relative;background:var(--eds-primary);color:var(--eds-on-primary);isolation:isolate}
.eds-s-hero.eds-v-overlay .eds-hero__title,.eds-s-hero.eds-v-overlay .eds-hero__lead,.eds-s-hero.eds-v-overlay .eds-eyebrow{color:#fff}
.eds-hero__backdrop{position:absolute;inset:0;z-index:-1}
.eds-hero__backdrop .eds-img{height:100%;border-radius:0}
.eds-hero__backdrop::after{content:"";position:absolute;inset:0;background:rgb(0 0 0 / .6)}
.eds-s-hero.eds-v-overlay .eds-btn--primary{background:#fff;color:#111;border-color:#fff}
.eds-s-hero.eds-v-overlay .eds-btn--secondary{color:#fff;border-color:#fff}
.eds-s-hero.eds-v-overlay.eds-no-image .eds-hero__title,.eds-s-hero.eds-v-overlay.eds-no-image .eds-hero__lead,.eds-s-hero.eds-v-overlay.eds-no-image .eds-eyebrow{color:var(--eds-on-primary)}
@media (min-width:52rem){.eds-v-split:not(.eds-no-image) .eds-hero__inner{grid-template-columns:1fr 1fr}}

/* Split layouts */
.eds-split{display:grid;gap:var(--eds-gap);align-items:center}
@media (min-width:52rem){.eds-split{grid-template-columns:1fr 1fr}.eds-v-image_right .eds-split__media{order:2}}
.eds-split__text h2{margin-top:0}

/* Banners */
.eds-banner{background:var(--eds-surface);border-block:1px solid var(--eds-border)}
.eds-banner__inner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--eds-gap)}
.eds-banner__text{max-width:42rem}.eds-banner__text h2,.eds-banner__text p{margin-bottom:.35em}
.eds-banner .eds-actions{margin-top:0}
.eds-banner.eds-v-inverted{background:var(--eds-primary);color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted h2,.eds-banner.eds-v-inverted p{color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted .eds-btn--primary{background:var(--eds-on-primary);color:var(--eds-primary);border-color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted .eds-btn--secondary{color:var(--eds-on-primary);border-color:var(--eds-on-primary)}
.eds-banner.eds-v-inverted :focus-visible{outline-color:var(--eds-on-primary)}
.eds-main>.eds-banner:nth-of-type(even){background:var(--eds-surface)}
.eds-main>.eds-banner.eds-v-inverted:nth-of-type(even){background:var(--eds-primary)}

/* Cards */
.eds-cards{display:grid;gap:var(--eds-gap);margin:0;padding:0;list-style:none}
.eds-cards--grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,16rem),1fr))}
.eds-cards--tiles{grid-template-columns:repeat(auto-fill,minmax(min(100%,12rem),1fr))}
.eds-cards--list{grid-template-columns:1fr}
.eds-card{display:flex;flex-direction:column;overflow:hidden;background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:var(--eds-radius);box-shadow:var(--eds-shadow)}
.eds-main>section:nth-of-type(even) .eds-card{background:var(--eds-bg)}
.eds-cards--list .eds-card{flex-direction:row;flex-wrap:wrap}
.eds-cards--list .eds-card__media{flex:0 0 min(100%,14rem)}
.eds-cards--list .eds-card__body{flex:1 1 16rem}
.eds-card__media .eds-img{border-radius:0;aspect-ratio:4/3}
.eds-card__body{display:flex;flex-direction:column;align-items:flex-start;gap:.15rem;padding:calc(var(--eds-density) * 1.25rem);flex:1}
.eds-card__title{margin:0 0 .25em;display:flex;gap:.6rem;align-items:baseline}
.eds-card__number{display:inline-grid;place-items:center;min-width:1.9rem;height:1.9rem;border-radius:999px;background:var(--eds-primary);color:var(--eds-on-primary);font-size:.95rem}
.eds-card__text{margin:0 0 .5em}
.eds-card__meta{margin:0;color:var(--eds-muted);font-size:.95rem}
.eds-card .eds-btn{margin-top:auto;min-height:2.5rem;padding-block:.45rem}
.eds-price{margin:.25rem 0;font-weight:700;color:var(--eds-text)}
.eds-badge{display:inline-block;margin:0 0 .35rem;padding:.1rem .6rem;border:1px solid var(--eds-muted);border-radius:999px;color:var(--eds-text);font-size:.8rem;font-weight:600}
.eds-meta{margin:0 0 1em;padding-left:1.1rem;color:var(--eds-muted)}

/* Catalogue rows and menus */
.eds-rows{list-style:none;margin:0;padding:0;display:grid;gap:1rem}
.eds-row{border-bottom:1px dotted var(--eds-muted);padding-bottom:.9rem}
.eds-row__head{display:flex;justify-content:space-between;gap:1rem;font-weight:600}
.eds-row .eds-price{margin:0}
.eds-row__text{margin:.25rem 0 0;color:var(--eds-muted)}
.eds-menu{display:grid;gap:calc(var(--eds-density) * 2.5rem)}
.eds-menu__group h3{padding-bottom:.4rem;border-bottom:2px solid var(--eds-primary)}
@media (min-width:52rem){.eds-s-menu.eds-v-columns .eds-menu{grid-template-columns:1fr 1fr}}
.eds-tabs ul{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 calc(var(--eds-density) * 1.75rem);padding:0;list-style:none}
.eds-tabs a{display:inline-block;padding:.45rem 1.1rem;border:1px solid var(--eds-primary);border-radius:999px;text-decoration:none;font-weight:600}
.eds-tabs a:hover{background:var(--eds-primary);color:var(--eds-on-primary)}
.eds-category{margin-top:calc(var(--eds-density) * 2.5rem);scroll-margin-top:1rem}

/* People */
.eds-people{display:grid;gap:var(--eds-gap);margin:0;padding:0;list-style:none}
.eds-people--cards{grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr))}
.eds-person{display:flex;flex-direction:column;gap:.75rem}
.eds-person__photo{width:8rem}.eds-person__photo .eds-img{aspect-ratio:1;border-radius:999px}
.eds-person__role{margin:0 0 .5em;color:var(--eds-muted);font-weight:600}
.eds-person__contact{display:flex;flex-wrap:wrap;gap:.25rem 1rem;margin:0}
.eds-people--compact .eds-person{flex-direction:row;align-items:flex-start;border-bottom:1px solid var(--eds-border);padding-bottom:1rem}
.eds-people--compact .eds-person__photo{width:4.5rem;flex:none}
.eds-s-agent_card.eds-v-featured .eds-person{flex-direction:row;gap:1.5rem}

/* Galleries */
.eds-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,13rem),1fr));gap:calc(var(--eds-gap) * .6);margin:0;padding:0;list-style:none}
.eds-gallery figure{margin:0}
.eds-gallery figcaption{margin-top:.4rem;color:var(--eds-muted);font-size:.9rem}
.eds-gallery .eds-img{aspect-ratio:1}
.eds-v-mosaic .eds-gallery{grid-auto-flow:dense}
.eds-v-mosaic .eds-gallery__item:nth-child(5n+1){grid-column:span 2}
.eds-v-mosaic .eds-gallery__item:nth-child(5n+1) .eds-img{aspect-ratio:2/1}
.eds-v-staggered .eds-gallery__item:nth-child(even){margin-top:1.5rem}
.eds-v-staggered .eds-gallery .eds-img{aspect-ratio:3/4}

/* Quotes, FAQ, steps, notices, credentials */
.eds-quotes{display:grid;gap:var(--eds-gap);grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr));margin:0;padding:0;list-style:none}
.eds-v-single .eds-quotes{grid-template-columns:1fr;max-width:44rem}
.eds-quote{margin:0;padding:calc(var(--eds-density) * 1.5rem);background:var(--eds-bg);border:1px solid var(--eds-border);border-radius:var(--eds-radius)}
.eds-quote blockquote{margin:0 0 1rem;font-size:1.1rem}
.eds-quote figcaption{display:flex;flex-direction:column;color:var(--eds-muted)}
.eds-quote figcaption strong{color:var(--eds-text)}
.eds-faq{max-width:48rem}
.eds-faq__item{border-bottom:1px solid var(--eds-border)}
.eds-faq__item summary{cursor:pointer;padding:1rem 0;font-weight:600;font-family:var(--eds-font-heading)}
.eds-faq__item p{margin:0 0 1rem;color:var(--eds-muted)}
.eds-steps{counter-reset:step;display:grid;gap:var(--eds-gap);margin:0 0 1rem;padding:0;list-style:none;max-width:44rem}
.eds-steps__item{counter-increment:step;position:relative;padding-left:3.5rem}
.eds-steps__item::before{content:counter(step);position:absolute;left:0;top:0;display:grid;place-items:center;width:2.4rem;height:2.4rem;border-radius:999px;background:var(--eds-primary);color:var(--eds-on-primary);font-weight:700}
.eds-steps__item h3{margin-bottom:.15em}.eds-steps__item p{margin:0;color:var(--eds-muted)}
.eds-notices,.eds-credentials{list-style:none;margin:0;padding:0;display:grid;gap:1rem;max-width:44rem}
.eds-notices__item{padding-left:1rem;border-left:4px solid var(--eds-accent)}
.eds-notices__item h3,.eds-notices__item p{margin-bottom:.2em}
.eds-date{margin:0;font-weight:700;color:var(--eds-accent)}
.eds-credentials li{display:flex;flex-direction:column;border-bottom:1px solid var(--eds-border);padding-bottom:.75rem}
.eds-credentials span{color:var(--eds-muted)}

/* Contact, hours, social */
.eds-contact{display:grid;gap:1rem;margin:0}
.eds-contact__row{display:grid;gap:.1rem}
.eds-contact dt{font-weight:700;font-family:var(--eds-font-heading)}
.eds-contact dd{margin:0}.eds-contact address{font-style:normal}
@media (min-width:52rem){.eds-s-contact_block.eds-v-split .eds-contact{grid-template-columns:repeat(2,1fr)}}
.eds-hours{border-collapse:collapse;width:min(100%,28rem)}
.eds-hours th,.eds-hours td{padding:.5rem 0;border-bottom:1px solid var(--eds-border);text-align:left}
.eds-hours th{font-weight:600;padding-right:1.5rem}
.eds-social{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin:0;padding:0;list-style:none}

/* Forms */
.eds-form{max-width:40rem}
.eds-form fieldset{border:0;margin:0;padding:0;min-width:0}
.eds-field{margin-bottom:1.1rem}
.eds-field label{display:block;margin-bottom:.3rem;font-weight:600}
.eds-required{font-weight:400;color:var(--eds-muted)}
.eds-field input,.eds-field textarea{display:block;width:100%;padding:.7rem .8rem;border:1px solid var(--eds-muted);border-radius:calc(var(--eds-radius) / 2);background:var(--eds-bg);color:var(--eds-text);font:inherit}
.eds-consent,.eds-form-note{color:var(--eds-muted);font-size:.9rem}
.eds-form-note{margin-top:.75rem;padding:.6rem .8rem;border:1px dashed var(--eds-muted);border-radius:calc(var(--eds-radius) / 2)}

/* Footer */
.eds-footer{background:var(--eds-surface);border-top:1px solid var(--eds-border);padding-block:calc(var(--eds-density) * 2.5rem) 1rem;margin-top:auto}
.eds-footer__inner{display:grid;gap:var(--eds-gap)}
@media (min-width:44rem){.eds-footer__inner{grid-template-columns:1fr 1fr}}
.eds-footer p{margin:0 0 .35rem}
.eds-footer__name{font-family:var(--eds-font-heading);font-weight:700;font-size:1.15rem}
.eds-footer__legal{margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--eds-border);color:var(--eds-muted);font-size:.9rem}
.eds-footer__legal p{margin:0}

@media (forced-colors:active){.eds-btn,.eds-card,.eds-quote{border:1px solid CanvasText}}
`;

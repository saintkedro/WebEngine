import { createManifest } from '@eds/content-model';
import { defineTheme } from '../src/index.ts';

/** A minimal theme used to exercise the renderer without any real theme package. */
export const fixtureTheme = defineTheme({
  manifest: createManifest({
    key: 'fixture-theme',
    name: 'Fixture theme',
    description: 'A theme that exists only to test the renderer.',
    industry: 'retail_fashion',
    palettes: [
      {
        key: 'standard',
        name: 'Standard',
        colours: {
          background: '#ffffff', surface: '#f4f4f1', text: '#1a1a1a', muted: '#4a4a4a',
          primary: '#1f3a5f', accent: '#8a3b00', border: '#d6d6d0',
        },
      },
      {
        key: 'night',
        name: 'Night',
        colours: {
          background: '#101820', surface: '#1b2733', text: '#f2f2f2', muted: '#c4ccd4',
          primary: '#8fc1ff', accent: '#ffb27a', border: '#33414f',
        },
      },
    ],
    fontPairings: [
      { key: 'system', name: 'System', heading: 'system-ui, sans-serif', body: 'system-ui, sans-serif' },
      { key: 'serif', name: 'Serif', heading: 'Georgia, serif', body: 'system-ui, sans-serif' },
    ],
    shape: { radius: 'small', shadow: 'none' },
    withoutVariants: { hero: ['overlay'] },
  }),
  css: '.eds-root[data-eds-theme="fixture-theme"] .eds-card > .eds-card__body{gap:.25rem}',
});

import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'food-hearth',
  name: 'Hearth',
  description: 'A warm, serif-led theme for restaurants, bakeries and kitchens: menu-first, with an optional dark evening palette.',
  industry: 'restaurants_food',
  palettes: [
    {
      key: 'ember',
      name: 'Ember',
      colours: {
        background: '#fffaf3',
        surface: '#f6e9d7',
        text: '#2b1d14',
        muted: '#5f4a3a',
        primary: '#8b2e16',
        accent: '#8a5a00',
        border: '#e3d2ba'
      }
    },
    {
      key: 'charcoal',
      name: 'Charcoal',
      colours: {
        background: '#181311',
        surface: '#241c18',
        text: '#f6eee6',
        muted: '#cdbfb1',
        primary: '#f0a36b',
        accent: '#e6c27a',
        border: '#3d322b'
      }
    }
  ],
  fontPairings: [
    {
      key: 'classic',
      name: 'Classic serif',
      heading: 'Georgia, Palatino, \'Palatino Linotype\', serif',
      body: 'system-ui, \'Segoe UI\', sans-serif'
    }
  ],
  shape: {
    radius: 'small',
    shadow: 'none'
  },
  defaultVariants: {
    menu: 'columns',
    specials: 'cards'
  }
});

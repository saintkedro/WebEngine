import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'food-fresh',
  name: 'Fresh',
  description: 'A light, leafy theme for cafes, juice bars, catering and quick-service food, with large photography and clear ordering calls to action.',
  industry: 'restaurants_food',
  palettes: [
    {
      key: 'leaf',
      name: 'Leaf',
      colours: {
        background: '#ffffff',
        surface: '#eef7ee',
        text: '#14231a',
        muted: '#44564a',
        primary: '#1b6b3a',
        accent: '#b4470a',
        border: '#d4e6d6'
      }
    },
    {
      key: 'citrus',
      name: 'Citrus',
      colours: {
        background: '#fffdf5',
        surface: '#fdf3d1',
        text: '#2a2410',
        muted: '#5a5030',
        primary: '#9a4a00',
        accent: '#2b6b2b',
        border: '#ead9a0'
      }
    }
  ],
  fontPairings: [
    {
      key: 'friendly',
      name: 'Friendly sans',
      heading: '\'Trebuchet MS\', \'Segoe UI\', sans-serif',
      body: 'system-ui, \'Segoe UI\', sans-serif'
    }
  ],
  shape: {
    radius: 'large',
    shadow: 'soft'
  },
  customisation: {
    buttonShapes: [
      'pill',
      'rounded'
    ]
  },
  defaultVariants: {
    menu: 'default',
    food_gallery: 'mosaic'
  }
});

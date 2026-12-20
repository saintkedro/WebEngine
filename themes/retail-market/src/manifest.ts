import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'retail-market',
  name: 'Market',
  description: 'A bright, friendly shop front with rounded cards and prominent product tiles, suited to shops that sell a lot of different things.',
  industry: 'retail_fashion',
  palettes: [
    {
      key: 'market',
      name: 'Market orange',
      colours: {
        background: '#ffffff',
        surface: '#fff4e5',
        text: '#1f2937',
        muted: '#4b5563',
        primary: '#c2410c',
        accent: '#0f766e',
        border: '#e5dccf'
      }
    },
    {
      key: 'berry',
      name: 'Berry',
      colours: {
        background: '#ffffff',
        surface: '#fdf2f8',
        text: '#1f2937',
        muted: '#4b5563',
        primary: '#9d174d',
        accent: '#1d4ed8',
        border: '#ecd6e2'
      }
    }
  ],
  fontPairings: [
    {
      key: 'rounded',
      name: 'Friendly sans',
      heading: '\'Trebuchet MS\', \'Segoe UI\', sans-serif',
      body: '\'Trebuchet MS\', \'Segoe UI\', sans-serif'
    }
  ],
  shape: {
    radius: 'large',
    shadow: 'soft'
  },
  customisation: {
    headerStyles: [
      'bar',
      'centered'
    ],
    buttonShapes: [
      'pill',
      'rounded'
    ],
    densities: [
      'comfortable',
      'compact'
    ]
  },
  defaultVariants: {
    featured_items: 'cards',
    item_grid: 'cards'
  }
});

import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'hospitality-coast',
  name: 'Coast',
  description: 'A bright, airy theme for beach hotels, resorts and short-let apartments, with rounded cards and a cheerful, sunny feel.',
  industry: 'hotels_hospitality',
  palettes: [
    {
      key: 'sea',
      name: 'Sea',
      colours: {
        background: '#ffffff',
        surface: '#e9f6f9',
        text: '#0f2a35',
        muted: '#3f5a66',
        primary: '#0a6c85',
        accent: '#b5470d',
        border: '#cfe5ea'
      }
    },
    {
      key: 'sunset',
      name: 'Sunset',
      colours: {
        background: '#fffdfb',
        surface: '#fdeee6',
        text: '#2b1a14',
        muted: '#5e443a',
        primary: '#b3391b',
        accent: '#1a5f7a',
        border: '#f0d5c8'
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
    room_list: 'cards',
    amenities: 'grid',
    offers: 'cards'
  }
});

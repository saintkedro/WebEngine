import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'estate-haven',
  name: 'Haven',
  description: 'A warm, approachable theme for homes and lettings, with rounded property cards and a welcoming, family-friendly tone.',
  industry: 'real_estate',
  palettes: [
    {
      key: 'sage',
      name: 'Sage',
      colours: {
        background: '#fdfcfa',
        surface: '#eef3ee',
        text: '#1d2a24',
        muted: '#4a5a52',
        primary: '#2f6f5e',
        accent: '#a3471f',
        border: '#d7e0d9'
      }
    },
    {
      key: 'sand',
      name: 'Sand',
      colours: {
        background: '#fffdf9',
        surface: '#f6efe4',
        text: '#2a2118',
        muted: '#5b4d3d',
        primary: '#7a4a1d',
        accent: '#1f5f8b',
        border: '#e5d8c3'
      }
    }
  ],
  fontPairings: [
    {
      key: 'rounded',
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
    ],
    headerStyles: [
      'bar',
      'centered'
    ]
  },
  defaultVariants: {
    property_grid: 'cards',
    agent_card: 'cards'
  }
});

import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'estate-landmark',
  name: 'Landmark',
  description: 'An authoritative, structured look for estate agents and developers: strong headings, clear property listings and an agent-led contact path.',
  industry: 'real_estate',
  palettes: [
    {
      key: 'navy',
      name: 'Navy and brass',
      colours: {
        background: '#ffffff',
        surface: '#f1f3f6',
        text: '#0f1b2d',
        muted: '#475467',
        primary: '#12284c',
        accent: '#8a6100',
        border: '#d6dbe3'
      }
    },
    {
      key: 'slate',
      name: 'Slate',
      colours: {
        background: '#0e1726',
        surface: '#17233a',
        text: '#eef2f8',
        muted: '#b9c4d6',
        primary: '#9cc2ff',
        accent: '#f0c36a',
        border: '#2b3b57'
      }
    }
  ],
  fontPairings: [
    {
      key: 'serif',
      name: 'Serif headings',
      heading: 'Georgia, \'Times New Roman\', serif',
      body: 'system-ui, \'Segoe UI\', sans-serif'
    }
  ],
  shape: {
    radius: 'small',
    shadow: 'soft'
  },
  customisation: {
    buttonShapes: [
      'square',
      'rounded'
    ]
  },
  defaultVariants: {
    property_grid: 'cards',
    agent_card: 'featured'
  }
});

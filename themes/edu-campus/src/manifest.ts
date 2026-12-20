import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'edu-campus',
  name: 'Campus',
  description: 'A lively, welcoming theme for nursery, primary and secondary schools and training centres, with admissions steps and notices up front.',
  industry: 'schools_education',
  palettes: [
    {
      key: 'blue',
      name: 'School blue',
      colours: {
        background: '#ffffff',
        surface: '#eef4ff',
        text: '#172033',
        muted: '#475066',
        primary: '#1e40af',
        accent: '#b45309',
        border: '#d6e0f5'
      }
    },
    {
      key: 'green',
      name: 'Meadow',
      colours: {
        background: '#ffffff',
        surface: '#eef7f0',
        text: '#13261b',
        muted: '#445a4c',
        primary: '#166534',
        accent: '#9a3412',
        border: '#d2e6d8'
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
    programmes: 'cards',
    facilities: 'grid'
  }
});

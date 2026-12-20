import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'retail-atelier',
  name: 'Atelier',
  description: 'A restrained, editorial look for fashion and accessories brands: generous space, serif headings and small capitals.',
  industry: 'retail_fashion',
  palettes: [
    {
      key: 'ivory',
      name: 'Ivory and ink',
      colours: {
        background: '#faf8f5',
        surface: '#f0ebe3',
        text: '#1c1a18',
        muted: '#5a544d',
        primary: '#1c1a18',
        accent: '#8c5a2b',
        border: '#d9d2c7'
      }
    },
    {
      key: 'midnight',
      name: 'Midnight',
      colours: {
        background: '#14120f',
        surface: '#201d19',
        text: '#f3efe8',
        muted: '#c2baae',
        primary: '#e8d9bd',
        accent: '#d9a066',
        border: '#3a352e'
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
    radius: 'none',
    shadow: 'none'
  },
  customisation: {
    headerStyles: [
      'centered',
      'bar',
      'minimal'
    ],
    defaultHeaderStyle: 'centered',
    densities: [
      'spacious',
      'comfortable'
    ],
    buttonShapes: [
      'square',
      'rounded'
    ]
  },
  defaultVariants: {
    lookbook: 'staggered',
    hero: 'centered'
  }
});

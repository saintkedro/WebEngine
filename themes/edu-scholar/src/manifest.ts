import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'edu-scholar',
  name: 'Scholar',
  description: 'A traditional, dignified theme for established schools, colleges and academies: serif type, crest-friendly header and calm colour.',
  industry: 'schools_education',
  palettes: [
    {
      key: 'maroon',
      name: 'Maroon and blue',
      colours: {
        background: '#fffdf8',
        surface: '#f4efe3',
        text: '#231f1a',
        muted: '#5a5247',
        primary: '#7a1f2b',
        accent: '#1f4e79',
        border: '#ddd3bd'
      }
    },
    {
      key: 'forest',
      name: 'Forest',
      colours: {
        background: '#fdfdf9',
        surface: '#eef2ea',
        text: '#1c2419',
        muted: '#4d5a48',
        primary: '#1f5233',
        accent: '#8a4b08',
        border: '#d5ddcc'
      }
    }
  ],
  fontPairings: [
    {
      key: 'serif',
      name: 'Serif headings',
      heading: 'Georgia, Palatino, \'Palatino Linotype\', serif',
      body: 'Georgia, \'Times New Roman\', serif'
    }
  ],
  shape: {
    radius: 'small',
    shadow: 'none'
  },
  customisation: {
    headerStyles: [
      'centered',
      'bar'
    ],
    defaultHeaderStyle: 'centered',
    buttonShapes: [
      'square',
      'rounded'
    ]
  },
  defaultVariants: {
    programmes: 'list',
    staff_directory: 'cards'
  }
});

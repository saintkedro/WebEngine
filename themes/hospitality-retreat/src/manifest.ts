import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'hospitality-retreat',
  name: 'Retreat',
  description: 'A calm, spacious theme for hotels, lodges and guesthouses: large imagery, quiet colour and room listings that lead to an enquiry.',
  industry: 'hotels_hospitality',
  palettes: [
    {
      key: 'stone',
      name: 'Stone and moss',
      colours: {
        background: '#faf7f2',
        surface: '#ece6da',
        text: '#26231f',
        muted: '#5a5348',
        primary: '#3d4a3a',
        accent: '#8a5b2a',
        border: '#d9d1c1'
      }
    },
    {
      key: 'evening',
      name: 'Evening',
      colours: {
        background: '#16181a',
        surface: '#212528',
        text: '#f1efe9',
        muted: '#c3c0b6',
        primary: '#cfd9c3',
        accent: '#e2b87d',
        border: '#383d41'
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
    room_list: 'cards',
    amenities: 'list',
    offers: 'banner'
  }
});

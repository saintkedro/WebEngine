import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'services-counsel',
  name: 'Counsel',
  description: 'A formal, trust-building theme for law, accounting, consulting and advisory firms: serif headings, credentials and a considered pace.',
  industry: 'professional_services',
  palettes: [
    {
      key: 'plum',
      name: 'Plum and bronze',
      colours: {
        background: '#ffffff',
        surface: '#f5f4f0',
        text: '#1a1a1a',
        muted: '#4d4d4d',
        primary: '#43224f',
        accent: '#7a5200',
        border: '#ddd9d0'
      }
    },
    {
      key: 'navy',
      name: 'Navy',
      colours: {
        background: '#ffffff',
        surface: '#f2f4f8',
        text: '#111827',
        muted: '#4b5563',
        primary: '#1e3a5f',
        accent: '#6b4a00',
        border: '#d8dde6'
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
    buttonShapes: [
      'square',
      'rounded'
    ]
  },
  defaultVariants: {
    service_list: 'list',
    team_profiles: 'cards'
  }
});

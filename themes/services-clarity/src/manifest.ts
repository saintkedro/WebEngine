import { createManifest } from '@eds/content-model';

// Data only: this module must stay free of React so the catalogue, registry sync and seed
// tooling can read it without loading any renderer code.
export const manifest = createManifest({
  key: 'services-clarity',
  name: 'Clarity',
  description: 'A clean, modern theme for consultants, agencies and technical services: tidy grids, plain language and a strong call to action.',
  industry: 'professional_services',
  palettes: [
    {
      key: 'blue',
      name: 'Clear blue',
      colours: {
        background: '#ffffff',
        surface: '#f3f6fb',
        text: '#111827',
        muted: '#475569',
        primary: '#1d4ed8',
        accent: '#0b7285',
        border: '#dbe3ef'
      }
    },
    {
      key: 'graphite',
      name: 'Graphite',
      colours: {
        background: '#ffffff',
        surface: '#f4f4f5',
        text: '#18181b',
        muted: '#52525b',
        primary: '#0f172a',
        accent: '#0f766e',
        border: '#e4e4e7'
      }
    }
  ],
  fontPairings: [
    {
      key: 'modern',
      name: 'Modern sans',
      heading: 'system-ui, \'Segoe UI\', sans-serif',
      body: 'system-ui, \'Segoe UI\', sans-serif'
    }
  ],
  shape: {
    radius: 'medium',
    shadow: 'soft'
  },
  defaultVariants: {
    service_list: 'grid',
    portfolio: 'grid'
  }
});

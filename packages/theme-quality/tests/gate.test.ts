import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { createManifest, SAMPLE_MEDIA_ASSETS } from '@eds/content-model';
import { defineTheme } from '@eds/theme-kit';
import { THEME_MANIFESTS } from '@eds/theme-registry';
import { loadTheme } from '@eds/theme-registry/load';
import { runQualityGate, type QualityReport } from '../src/index.ts';

const describeFindings = (report: QualityReport) =>
  report.findings
    .filter((f) => f.severity === 'error')
    .slice(0, 12)
    .map((f) => `${f.check}: ${f.message}${f.where ? ` [${f.where}]` : ''}`)
    .join('\n');

describe('every launch theme passes the quality gate', () => {
  for (const { key } of THEME_MANIFESTS) {
    it(key, { timeout: 120_000 }, async () => {
      const theme = await loadTheme(key);
      expect(theme).toBeDefined();
      const report = await runQualityGate(theme!, { accessibility: true });
      expect(describeFindings(report), `quality findings for ${key}`).toBe('');
      expect(report.passed).toBe(true);
      // The gate must really have looked: sections rendered across variants, pages checked, axe run.
      expect(report.stats.sectionRenders).toBeGreaterThan(100);
      expect(report.stats.axeRuns).toBeGreaterThan(5);
      expect(report.stats.cssBytes).toBeLessThanOrEqual(theme!.manifest.performance.maxCssBytes);
    });
  }

  it('ships every sample preview photograph in apps/web/public', () => {
    const webPublic = fileURLToPath(new URL('../../../apps/web/public', import.meta.url));
    for (const asset of SAMPLE_MEDIA_ASSETS) {
      const fullPath = join(webPublic, asset.src);
      expect(existsSync(fullPath), `missing ${asset.src}`).toBe(true);
      expect(statSync(fullPath).size, `empty ${asset.src}`).toBeGreaterThan(8_000);
    }
  });
});

describe('the gate catches broken themes', () => {
  const manifest = (overrides: Partial<Parameters<typeof createManifest>[0]> = {}) =>
    createManifest({
      key: 'broken-theme',
      name: 'Broken theme',
      description: 'A theme that is broken on purpose.',
      industry: 'retail_fashion',
      palettes: [
        {
          key: 'light',
          name: 'Light',
          colours: {
            background: '#ffffff',
            surface: '#f4f4f1',
            text: '#1a1a1a',
            muted: '#4a4a4a',
            primary: '#1f3a5f',
            accent: '#8a3b00',
            border: '#d6d6d0',
          },
        },
        {
          key: 'dark',
          name: 'Dark',
          colours: {
            background: '#101820',
            surface: '#1b2733',
            text: '#f2f2f2',
            muted: '#c4ccd4',
            primary: '#8fc1ff',
            accent: '#ffb27a',
            border: '#33414f',
          },
        },
      ],
      fontPairings: [
        {
          key: 'system',
          name: 'System',
          heading: 'system-ui, sans-serif',
          body: 'system-ui, sans-serif',
        },
      ],
      shape: { radius: 'small', shadow: 'none' },
      ...overrides,
    });

  const checks = (report: QualityReport) => new Set(report.findings.map((f) => f.check));

  it('passes a well-formed theme, so the negative cases below mean something', async () => {
    const report = await runQualityGate(defineTheme({ manifest: manifest(), css: '' }));
    expect(describeFindings(report)).toBe('');
  });

  it('fails a palette with unreadable text', async () => {
    const bad = manifest();
    bad.palettes[0]!.colours.muted = '#b0b0b0';
    bad.palettes[0]!.colours.accent = '#ffe08a';
    const report = await runQualityGate(defineTheme({ manifest: bad, css: '' }));
    expect(report.passed).toBe(false);
    expect(checks(report)).toContain('palette-contrast');
  });

  it('fails a stylesheet that loads outside resources or ignores reduced motion', async () => {
    const report = await runQualityGate(
      defineTheme({
        manifest: manifest(),
        css: '@import url(https://fonts.example/x.css);.eds-card{transition:transform .2s}',
      }),
    );
    expect(report.passed).toBe(false);
    expect(checks(report)).toContain('css-external');
    expect(checks(report)).toContain('motion');
  });

  it('fails a theme that adds scripts or breaks the heading structure', async () => {
    const theme = defineTheme({
      manifest: manifest(),
      css: '',
      renderers: {
        hero: () =>
          createElement(
            'section',
            null,
            createElement('h1', null, 'One'),
            createElement('h1', null, 'Two'),
            createElement('h4', null, 'Skipped levels'),
            createElement('script', null, 'alert(1)'),
          ),
      },
    });
    const report = await runQualityGate(theme);
    expect(report.passed).toBe(false);
    expect(checks(report)).toContain('headings');
    expect(checks(report)).toContain('unsafe-markup');
  });

  it('fails a theme that offers fewer than two palettes', async () => {
    const one = manifest();
    const report = await runQualityGate(
      defineTheme({ manifest: { ...one, palettes: [one.palettes[0]!] }, css: '' }),
    );
    expect(checks(report)).toContain('palettes');
  });
});

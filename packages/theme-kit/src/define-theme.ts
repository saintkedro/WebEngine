import { themeManifest } from '@eds/content-model';
import { BASE_CSS } from './base-css.ts';
import type { ThemeDefinition } from './types.ts';

/** Declares a theme. Fails at import time if the manifest is invalid or the CSS exceeds the theme's own budget. */
export function defineTheme(definition: ThemeDefinition): ThemeDefinition {
  const manifest = themeManifest.parse(definition.manifest);
  const cssBytes = new TextEncoder().encode(`${BASE_CSS}\n${definition.css}`).length;
  if (cssBytes > manifest.performance.maxCssBytes) {
    throw new Error(
      `Theme ${manifest.key} ships ${cssBytes} bytes of CSS; its budget is ${manifest.performance.maxCssBytes}`,
    );
  }
  return { ...definition, manifest };
}

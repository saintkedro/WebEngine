export { applyThemeSwitch, previewThemeSwitch, type ThemeSwitchRequest } from './apply.ts';
export { getPublishedTheme, listPublishedThemes, type CatalogueTheme } from './catalogue.ts';
export { syncThemeRegistry, type SyncOptions, type SyncReport } from './registry.ts';
export {
  planThemeSwitch,
  type SwitchPlan,
  type SwitchPlanInput,
  type SwitchSection,
  type VariantChange,
  type VariantMemory,
} from './switch-plan.ts';
export { saveCustomisation, type CustomisationRequest, type CustomisationResult } from './customise.ts';

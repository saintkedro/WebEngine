import { z } from 'zod';
import type { HostConfig } from './hosts.ts';

// Environment configuration. Secrets are read only on the server and never have a
// NEXT_PUBLIC_ prefix. Missing optional integrations disable features visibly;
// they never fall back to fake behaviour.

const schema = z.object({
  EDS_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  EDS_MARKETING_HOST: z.string().default('localhost:3000'),
  EDS_APP_HOST: z.string().default('app.localhost:3000'),
  EDS_ADMIN_HOST: z.string().default('admin.localhost:3000'),
  EDS_PREVIEW_HOST: z.string().default('preview.localhost:3000'),
  /** Signs draft preview links. Without it, draft previews are switched off. At least 32 characters. */
  EDS_PREVIEW_SECRET: z.string().min(32).optional(),
  EDS_ENABLE_DESIGN_SYSTEM: z.enum(['true', 'false']).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),
  DATABASE_URL: z.string().startsWith('postgres').optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
      throw new Error(`Invalid environment configuration: ${fields}`);
    }
    cached = parsed.data;
  }
  return cached;
}

export function hostConfig(): HostConfig {
  const e = env();
  return {
    marketingHost: e.EDS_MARKETING_HOST.toLowerCase(),
    appHost: e.EDS_APP_HOST.toLowerCase(),
    adminHost: e.EDS_ADMIN_HOST.toLowerCase(),
    previewHost: e.EDS_PREVIEW_HOST.toLowerCase(),
  };
}

export function supabaseConfig(): { url: string; publishableKey: string } | null {
  const e = env();
  if (!e.NEXT_PUBLIC_SUPABASE_URL || !e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  return { url: e.NEXT_PUBLIC_SUPABASE_URL, publishableKey: e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
}

export function isProduction(): boolean {
  return env().EDS_ENV === 'production';
}

export function designSystemEnabled(): boolean {
  const flag = env().EDS_ENABLE_DESIGN_SYSTEM;
  return flag ? flag === 'true' : !isProduction();
}

/** Absolute origin for a surface, used in auth redirect links. */
export function originFor(host: string): string {
  const local = host.startsWith('localhost') || host.includes('.localhost');
  return `${local ? 'http' : 'https'}://${host}`;
}

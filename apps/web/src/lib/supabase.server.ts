import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseConfig } from './env.ts';

/**
 * Supabase client bound to the current request's cookies. Create one per request.
 * Returns null when Supabase is not configured for this environment.
 */
export async function createSupabaseServerClient() {
  // Read cookies first so callers always render per request, even when Supabase
  // is not configured at build time.
  const cookieStore = await cookies();
  const config = supabaseConfig();
  if (!config) return null;
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; the proxy refreshes sessions instead.
        }
      },
    },
  });
}

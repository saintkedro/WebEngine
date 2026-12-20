// Host-based routing (docs/02 section 6). One Next.js app serves four surfaces;
// the proxy rewrites each request into the internal segment for its host, so a
// route that belongs to one surface can never be reached from another host.

export type Surface = 'marketing' | 'app' | 'admin' | 'preview' | 'tenant';

export interface HostConfig {
  marketingHost: string;
  appHost: string;
  adminHost: string;
  /** Serves customers' signed draft previews. Kept off the tenant and app hosts so draft content never shares an origin with either. */
  previewHost: string;
}

export const SURFACE_SEGMENT: Record<Surface, string> = {
  marketing: 'site-marketing',
  app: 'site-app',
  admin: 'site-admin',
  preview: 'site-preview',
  tenant: 'site-tenant',
};

const HOST_PATTERN = /^[a-z0-9.-]+(:\d{1,5})?$/;

/** Lower-cases and validates a Host header. Returns null for anything malformed. */
export function normaliseHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const host = raw.trim().toLowerCase().replace(/\.$/, '');
  if (host.length > 260 || !HOST_PATTERN.test(host) || host.includes('..')) return null;
  return host;
}

export function classifyHost(host: string, config: HostConfig): Surface {
  if (host === config.adminHost) return 'admin';
  if (host === config.appHost) return 'app';
  if (host === config.previewHost) return 'preview';
  if (host === config.marketingHost || host === `www.${config.marketingHost}`) return 'marketing';
  return 'tenant';
}

/** The internal path a public request is served from. */
export function internalPath(surface: Surface, host: string, pathname: string): string {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const suffix = path === '/' ? '' : path;
  if (surface === 'tenant') {
    return `/${SURFACE_SEGMENT.tenant}/${encodeURIComponent(host)}${suffix}`;
  }
  return `/${SURFACE_SEGMENT[surface]}${suffix}`;
}

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { requestIdFrom } from '@eds/observability';
import { hostConfig, supabaseConfig } from './lib/env.ts';
import { classifyHost, internalPath, normaliseHost } from './lib/hosts.ts';

// Routes every request to the surface for its host, refreshes Supabase sessions on
// the app and admin hosts, and sends signed-out admin visitors to sign in.
// Authorisation is enforced again in every page and server action; this is only
// the first gate.

const ADMIN_PUBLIC_PATHS = new Set(['/sign-in']);

// Draft previews are private, short-lived and must never be indexed, cached or leaked through a
// Referer header (the access token is in the URL). They load no scripts and nothing from other origins.
const PREVIEW_HEADERS: Record<string, string> = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data: https:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
};

export async function proxy(request: NextRequest) {
  const host = normaliseHost(request.headers.get('host'));
  if (!host) {
    return new NextResponse('Bad Request', { status: 400 });
  }

  const surface = classifyHost(host, hostConfig());
  const { pathname } = request.nextUrl;
  const target = request.nextUrl.clone();
  target.pathname = internalPath(surface, host, pathname);

  const requestHeaders = new Headers(request.headers);
  const requestId = requestIdFrom(request.headers.get('x-request-id'));
  requestHeaders.set('x-request-id', requestId);
  requestHeaders.set('x-eds-surface', surface);

  const rewrite = () => {
    const response = NextResponse.rewrite(target, { request: { headers: requestHeaders } });
    response.headers.set('x-request-id', requestId);
    if (surface === 'preview') {
      for (const [name, value] of Object.entries(PREVIEW_HEADERS)) response.headers.set(name, value);
    }
    return response;
  };

  let response = rewrite();
  const supabase = supabaseConfig();
  if (!supabase || (surface !== 'app' && surface !== 'admin')) {
    return response;
  }

  const client = createServerClient(supabase.url, supabase.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        requestHeaders.set('cookie', request.headers.get('cookie') ?? '');
        response = rewrite();
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // Verifies the JWT and refreshes an expiring session, writing new cookies.
  const { data } = await client.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (surface === 'admin' && !signedIn && !ADMIN_PUBLIC_PATHS.has(pathname)) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = '/sign-in';
    signIn.search = '';
    const redirect = NextResponse.redirect(signIn);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  return response;
}

export const config = {
  // Static assets are served as-is; sample-media holds the self-hosted preview photographs.
  matcher: ['/((?!_next/static|_next/image|sample-media/|favicon.ico|robots.txt|sitemap.xml).*)'],
};

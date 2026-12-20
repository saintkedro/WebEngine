import type { NextConfig } from 'next';

const baseHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const cspBase = "base-uri 'self'; form-action 'self'; object-src 'none'";

// Nothing may frame EDS pages, except the sample theme previews, which the theme catalogue shows
// in a frame of its own origin at phone, tablet and desktop widths.
const noFraming = [
  { key: 'Content-Security-Policy', value: `frame-ancestors 'none'; ${cspBase}` },
  { key: 'X-Frame-Options', value: 'DENY' },
];
const sameOriginFraming = [
  { key: 'Content-Security-Policy', value: `frame-ancestors 'self'; ${cspBase}` },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: [
    '@eds/ui',
    '@eds/db',
    '@eds/content-model',
    '@eds/theme-kit',
    '@eds/theme-registry',
    '@eds/domain-content',
    '@eds/domain-themes',
    '@eds/domain-pricing',
    '@eds/domain-identity',
    '@eds/domain-entitlements',
    '@eds/observability',
    '@eds/theme-edu-campus',
    '@eds/theme-edu-scholar',
    '@eds/theme-estate-haven',
    '@eds/theme-estate-landmark',
    '@eds/theme-food-fresh',
    '@eds/theme-food-hearth',
    '@eds/theme-hospitality-coast',
    '@eds/theme-hospitality-retreat',
    '@eds/theme-retail-atelier',
    '@eds/theme-retail-market',
    '@eds/theme-services-clarity',
    '@eds/theme-services-counsel',
  ],
  async headers() {
    return [
      { source: '/:path*', headers: baseHeaders },
      { source: '/themes/:key/preview/:path*', headers: sameOriginFraming },
      { source: '/:path((?!themes/[^/]+/preview(?:/|$)).*)', headers: noFraming },
    ];
  },
};

export default nextConfig;

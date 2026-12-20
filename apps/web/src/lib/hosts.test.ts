import { describe, expect, it } from 'vitest';
import { classifyHost, internalPath, normaliseHost } from './hosts.ts';

const config = {
  marketingHost: 'everydaydigital.ng',
  appHost: 'app.everydaydigital.ng',
  adminHost: 'admin.everydaydigital.ng',
  previewHost: 'preview.everydaydigital.ng',
};

describe('host routing', () => {
  it('classifies EDS surfaces and treats every other host as a tenant site', () => {
    expect(classifyHost('everydaydigital.ng', config)).toBe('marketing');
    expect(classifyHost('www.everydaydigital.ng', config)).toBe('marketing');
    expect(classifyHost('app.everydaydigital.ng', config)).toBe('app');
    expect(classifyHost('admin.everydaydigital.ng', config)).toBe('admin');
    expect(classifyHost('preview.everydaydigital.ng', config)).toBe('preview');
    expect(classifyHost('mamaputkitchen.com', config)).toBe('tenant');
    expect(classifyHost('admin.everydaydigital.ng.evil.com', config)).toBe('tenant');
  });

  it('maps public paths into the internal segment for the surface', () => {
    expect(internalPath('marketing', 'x', '/')).toBe('/site-marketing');
    expect(internalPath('app', 'x', '/sign-in')).toBe('/site-app/sign-in');
    expect(internalPath('admin', 'x', '/pricing')).toBe('/site-admin/pricing');
    expect(internalPath('preview', 'x', '/abc.def/about')).toBe('/site-preview/abc.def/about');
    expect(internalPath('tenant', 'shop.ng', '/menu')).toBe('/site-tenant/shop.ng/menu');
  });

  it('keeps admin routes unreachable from other hosts', () => {
    expect(internalPath('marketing', 'x', '/site-admin')).toBe('/site-marketing/site-admin');
    expect(internalPath('tenant', 'shop.ng', '/site-admin')).toBe('/site-tenant/shop.ng/site-admin');
  });

  it('normalises and validates Host headers', () => {
    expect(normaliseHost('App.EverydayDigital.NG')).toBe('app.everydaydigital.ng');
    expect(normaliseHost('shop.ng.')).toBe('shop.ng');
    expect(normaliseHost('localhost:3000')).toBe('localhost:3000');
    expect(normaliseHost('bad host')).toBeNull();
    expect(normaliseHost('a..b')).toBeNull();
    expect(normaliseHost('x/y')).toBeNull();
    expect(normaliseHost(null)).toBeNull();
  });
});

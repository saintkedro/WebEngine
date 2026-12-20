#!/usr/bin/env node
// Keeps privileged code on the server (docs/16):
// - the database adapter and server-only helpers never reach client components;
// - the PGlite test harness never reaches application code;
// - no secret is exposed through a NEXT_PUBLIC_ variable;
// - raw HTML injection is not used in the web app.

import { fileURLToPath } from 'node:url';
import { report, walk } from './lib/walk.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const isTest = (rel) => /(^|\/)tests\//.test(rel) || /\.test\.[cm]?[jt]sx?$/.test(rel);
const importsOf = (text) =>
  [...text.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map(
    (m) => m[1] ?? m[2] ?? m[3],
  );

const SERVER_ONLY_MODULES = [
  /^@eds\/db(\/postgres)?$/,
  /^server-only$/,
  /^next\/headers$/,
  /\.server(\.ts)?$/,
  /^postgres$/,
];

const violations = [];

for (const file of walk(ROOT, ['apps', 'packages', 'themes'], ['.ts', '.tsx', '.js', '.mjs'])) {
  const { rel, text } = file;
  const imports = importsOf(text);
  const isClient = /^\s*['"]use client['"]/m.test(text.split('\n').slice(0, 5).join('\n'));

  if (!isTest(rel) && !rel.startsWith('packages/db/src/testing/')) {
    for (const spec of imports) {
      if (spec === '@eds/db/testing' || spec.startsWith('@electric-sql/pglite')) {
        if (!(rel === 'packages/db/src/pglite.ts' && spec === '@electric-sql/pglite')) {
          violations.push(`${rel}: imports test-only module ${spec}`);
        }
      }
    }
  }

  if (isClient) {
    for (const spec of imports) {
      if (SERVER_ONLY_MODULES.some((re) => re.test(spec))) {
        violations.push(`${rel}: client component imports server-only module ${spec}`);
      }
    }
  }

  if (rel.startsWith('apps/web/') && imports.includes('@eds/db/postgres')) {
    const serverOnly = imports.includes('server-only') || /\.server\.tsx?$/.test(rel);
    if (!serverOnly) violations.push(`${rel}: @eds/db/postgres must only be imported by server-only modules`);
  }

  for (const match of text.matchAll(/NEXT_PUBLIC_[A-Z0-9_]*(SECRET|SERVICE|PRIVATE|PASSWORD|DATABASE)[A-Z0-9_]*/g)) {
    violations.push(`${rel}: public environment variable looks secret: ${match[0]}`);
  }

  if (rel.startsWith('apps/web/') && !/\.server\.tsx?$/.test(rel) && /SUPABASE_SERVICE_ROLE|SERVICE_ROLE_KEY/.test(text)) {
    violations.push(`${rel}: service role credentials referenced outside a .server module`);
  }

  if (rel.startsWith('apps/web/') && /dangerouslySetInnerHTML/.test(text) && !text.includes('html-injection-ok:')) {
    violations.push(`${rel}: dangerouslySetInnerHTML is not allowed`);
  }
}

report('check-forbidden-imports', violations);

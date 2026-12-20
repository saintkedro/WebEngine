#!/usr/bin/env node
// Rejects hardcoded commercial prices (docs/08 section 10). Prices live only in the
// pricing engine. Allowed places: tests, seed data, documentation. A line that is
// genuinely not a price can be annotated with `price-literal-ok: <reason>`.

import { fileURLToPath } from 'node:url';
import { report, walk } from './lib/walk.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const ALLOWED = [
  /(^|\/)tests\//,
  /\.test\.[cm]?[jt]sx?$/,
  /^packages\/seed\/src\/data\.ts$/,
  /^tooling\/scripts\//,
];

const PATTERNS = [
  { name: 'naira amount', re: /₦\s*\d/ },
  { name: 'currency code with amount', re: /\b(?:NGN|USD|GBP|EUR)\s?\d/ },
  { name: 'currency-prefixed grouped amount', re: /(?:^|[\s"'`>(])(?:N|US\$|\$|£|€)\s?\d{1,3}(?:,\d{3})+\b/ },
  { name: 'naira in words with amount', re: /\d[\d,]*\s*(?:naira|kobo)\b/i },
  { name: 'flagship baseline amount', re: /\b(?:47[,_]?500|4[,_]?750[,_]?000)\b/ },
  { name: 'literal minor-unit amount', re: /\b(?:amount_?minor|amountMinor|unit_?amount_?minor|unitAmountMinor)\b\s*[:=]\s*\d{3,}/i },
];

const violations = [];
for (const file of walk(ROOT, ['apps', 'packages', 'themes', 'supabase'], ['.ts', '.tsx', '.js', '.mjs', '.css', '.sql', '.json'])) {
  if (ALLOWED.some((re) => re.test(file.rel))) continue;
  file.text.split(/\r?\n/).forEach((line, index) => {
    if (line.includes('price-literal-ok:')) return;
    for (const { name, re } of PATTERNS) {
      if (re.test(line)) {
        violations.push(`${file.rel}:${index + 1} ${name}: ${line.trim().slice(0, 120)}`);
      }
    }
  });
}

report('check-price-literals', violations);

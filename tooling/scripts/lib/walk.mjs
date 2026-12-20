import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.next', '.turbo', 'coverage', 'dist', 'build', '.git']);

/** Yields { path, rel, text } for files under roots whose extension is in exts. */
export function* walk(rootDir, roots, exts) {
  for (const root of roots) {
    const start = join(rootDir, root);
    let stat;
    try {
      stat = statSync(start);
    } catch {
      continue;
    }
    const stack = stat.isDirectory() ? [start] : [];
    if (stat.isFile()) stack.push(start);
    while (stack.length > 0) {
      const current = stack.pop();
      const s = statSync(current);
      if (s.isDirectory()) {
        for (const entry of readdirSync(current)) {
          if (!SKIP_DIRS.has(entry)) stack.push(join(current, entry));
        }
      } else if (exts.some((ext) => current.endsWith(ext))) {
        yield {
          path: current,
          rel: relative(rootDir, current).split(sep).join('/'),
          text: readFileSync(current, 'utf8'),
        };
      }
    }
  }
}

export function report(name, violations) {
  if (violations.length === 0) {
    console.log(`${name}: OK`);
    return;
  }
  console.error(`${name}: ${violations.length} violation(s)`);
  for (const v of violations) console.error(`  ${v}`);
  process.exitCode = 1;
}

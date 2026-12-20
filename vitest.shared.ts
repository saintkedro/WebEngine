import { defineConfig } from 'vitest/config';

// Shared settings for packages whose tests start an in-process Postgres (PGlite).
// Each test file migrates a fresh database; under parallel CI load that can take
// well over Vitest's default 10 second hook timeout.
export default defineConfig({
  test: {
    hookTimeout: 120_000,
    testTimeout: 60_000,
  },
});

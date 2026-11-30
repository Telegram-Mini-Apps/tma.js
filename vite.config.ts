import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/*/vite.config.ts',
      // Tests @tma.js/sdk-solid against Solid 1, while its main config uses Solid 2.
      'packages/sdk-solid/vitest.solid-1.config.ts',
    ],
  },
});

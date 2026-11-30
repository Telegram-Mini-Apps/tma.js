import { defineConfig, mergeConfig } from 'vitest/config';

import baseConfig from './vite.config.js';

// The package supports both Solid versions. The base config tests it against Solid 2, which is
// the "solid-js" dev dependency, and this one against Solid 1, installed as "solid-js-1".
export default mergeConfig(baseConfig, defineConfig({
  test: {
    name: '@tma.js/sdk-solid (solid-1)',
    alias: { 'solid-js': 'solid-js-1' },
  },
}));

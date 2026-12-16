// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'web-build/*', 'coverage/*', '.expo/*', 'src/audio/manifest.ts'],
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // Millis does not use the React Compiler (see docs/DECISIONS.md). Game simulations
      // intentionally live in mutable refs for zero-allocation frame loops, and Reanimated
      // shared values are written through `.value`. These compiler-only rules would flag
      // exactly those deliberate patterns.
      'react-hooks/refs': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);

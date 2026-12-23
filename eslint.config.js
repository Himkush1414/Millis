// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const millis = require('./scripts/eslint-motion.js');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'web-build/*', 'coverage/*', '.expo/*', 'src/audio/manifest.ts'],
  },
  {
    plugins: { millis },
    rules: {
      'millis/worklet-captures': 'error',
      'millis/layout-animation-wrapper': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // Millis does not use the React Compiler (see docs/DECISIONS.md). Game simulations
      // intentionally live in mutable refs for zero-allocation frame loops, and Reanimated
      // shared values are written through `.value`. These compiler-only rules would flag
      // exactly those deliberate patterns.
      'react-hooks/refs': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/set-state-in-effect': 'off',
      // Worklet hooks go through src/anim/worklets.ts: no dependency arrays (ignored on
      // native) and, in dev, captured objects are deep-frozen like native does.
      'no-restricted-imports': ['error', {
        paths: [{
          name: 'react-native-reanimated',
          importNames: ['useAnimatedStyle', 'useDerivedValue', 'useAnimatedProps', 'useAnimatedReaction'],
          message: "Import worklet hooks from '@/anim/worklets' (see the comment at the top of that file).",
        }, {
          name: 'react-native-reanimated',
          importNames: ['withSpring', 'withDecay', 'BounceIn', 'BounceOut', 'ZoomIn', 'ZoomOut', 'StretchInX', 'StretchOutX', 'SlideInUp', 'SlideInDown', 'LinearTransition'],
          message: 'Millis has no springs, bounces or stretches: use Appear, Celebrate or withTiming with a curve from src/anim/motion.tsx.',
        }],
      }],
      'no-restricted-properties': ['error', ...['bounce', 'elastic', 'back'].map((property) => ({ object: 'Easing', property, message: 'No bounce: use a curve from src/anim/motion.tsx.' }))],
    },
  },
  {
    // Screens and overlays share one set of timings, so nothing feels like it came from another app.
    files: ['src/play/**/*.tsx', 'src/ui/**/*.tsx', 'src/app/**/*.tsx', 'src/fx/**/*.tsx'],
    ignores: ['src/app/index.tsx'], // the splash is timed to the hit in its sound
    rules: {
      'no-restricted-syntax': ['error',
        { selector: "CallExpression[callee.name='withTiming'] Property[key.name='duration'] > Literal", message: 'Use a timing from MOTION (src/anim/motion.tsx).' },
        { selector: "CallExpression[callee.property.name='duration'] > Literal", message: 'Use a timing from MOTION (src/anim/motion.tsx).' },
      ],
    },
  },
  {
    // Command-line tools: they run in Node and talk through the console.
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { Buffer: 'readonly', process: 'readonly', console: 'readonly', URL: 'readonly', WebSocket: 'readonly', fetch: 'readonly', setTimeout: 'readonly' } },
    rules: { 'no-console': 'off' },
  },
  {
    files: ['src/anim/worklets.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
]);

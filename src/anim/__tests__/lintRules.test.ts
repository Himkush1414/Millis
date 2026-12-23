/** The two motion lint rules (scripts/eslint-motion.js), on the exact code that warned on the phone. */
import { Linter } from 'eslint';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- plain CommonJS, as eslint.config.js loads it
const millis = require('../../../scripts/eslint-motion.js');

function lint(code: string): string[] {
  const config = {
    plugins: { millis },
    rules: { 'millis/worklet-captures': 'error', 'millis/layout-animation-wrapper': 'error' },
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
  };
  return new Linter().verify(code, [config as never]).map((m) => m.message);
}

describe('worklet-captures', () => {
  it.each([
    ['an imported object (Hud, play)', "import { MOTION } from 'm'; const s = useAnimatedStyle(() => ({ opacity: withTiming(1, { duration: MOTION.exitMs }) }));"],
    ['a prop (Clock Stop)', 'function H({ seg }) { return useAnimatedStyle(() => ({ opacity: seg.t0 })); }'],
    ["a function marked 'worklet' (Bounce Keeper)", "function f(l) { return (t) => { 'worklet'; return t - l.t0; }; }"],
    ['other worklet hooks', 'function f(o) { useDerivedValue(() => o.x); }'],
  ])('reports %s', (_n, code) => expect(lint(code)).toHaveLength(1));

  it.each([
    ['numbers taken out first', 'function H({ seg }) { const { t0 } = seg; return useAnimatedStyle(() => ({ opacity: t0 })); }'],
    ['shared values', 'function H({ clock }) { return useAnimatedStyle(() => ({ opacity: clock.value })); }'],
    ['arrays of numbers', "function p(xs, t) { 'worklet'; return xs[xs.length - 1] + Math.max(0, t); }"],
    ['its own locals', 'function H({ c }) { return useAnimatedStyle(() => { const o = { a: c.value }; return { opacity: o.a }; }); }'],
    ['library easing', "import { Easing } from 'react-native-reanimated'; function H() { return useAnimatedStyle(() => ({ opacity: Easing.linear(1) })); }"],
    ['ordinary functions', 'function f(o) { return () => o.x; }'],
  ])('allows %s', (_n, code) => expect(lint(code)).toEqual([]));
});

describe('layout-animation-wrapper', () => {
  it('reports a layout animation on the view that has the animated style', () => {
    expect(lint('function A({ style }) { const anim = useAnimatedStyle(() => ({ opacity: 1 })); return <Animated.View exiting={x} style={[style, anim]} />; }')).toHaveLength(1);
    expect(lint('const a = <Animated.View entering={x} style={{ opacity: 0.5 }} />;')).toHaveLength(1);
  });
  it('allows it on a wrapper', () => {
    expect(lint('function A() { const anim = useAnimatedStyle(() => ({ opacity: 1 })); return <Animated.View exiting={x} style={box}><Animated.View style={anim} /></Animated.View>; }')).toEqual([]);
  });
});

/*
 * Jest setup. Unit tests exercise pure logic and game metadata, never rendering, so native
 * animation/audio modules are replaced with light stubs that load under Node.
 */

/** A value that can be called, chained or read from forever: FadeIn.duration(300).delay(10)… */
function mockChainable() {
  const fn = function () {
    return proxy;
  };
  const proxy = new Proxy(fn, {
    get: (_t, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'then' ? undefined : proxy),
    apply: () => proxy,
  });
  return proxy;
}

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const Animated = {
    View: RN.View,
    Text: RN.Text,
    ScrollView: RN.ScrollView,
    Image: RN.Image,
    createAnimatedComponent: (c) => c,
  };
  const known = {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: (v) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    useDerivedValue: (f) => ({ value: f() }),
    withTiming: (v) => v,
    withSpring: (v) => v,
    withDelay: (_d, v) => v,
    withSequence: (...v) => v[v.length - 1],
    withRepeat: (v) => v,
    cancelAnimation: () => undefined,
    runOnJS: (f) => f,
    Easing: mockChainable(),
  };
  return new Proxy(known, { get: (t, k) => (k in t ? t[k] : mockChainable()) });
});

jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ play() {}, pause() {}, seekTo() {}, remove() {}, release() {}, volume: 1, loop: false }),
  setAudioModeAsync: async () => undefined,
}));

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

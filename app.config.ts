import type { ExpoConfig } from 'expo/config';

const BG = '#12103A';
/** The icon's night blue, so the icon opens into the splash. `brand.night` in src/theme/tokens.ts. */
const NIGHT = '#0D1138';

const config: ExpoConfig = {
  name: 'Millis',
  slug: 'millis',
  version: '1.0.0',
  description: '50 levels. One human limit. Fifty tiny reaction games.',
  // Phones are locked to portrait at runtime (src/stage/orientation.ts);
  // tablets and desktop browsers may rotate.
  orientation: 'default',
  icon: './assets/images/icon.png',
  scheme: 'millis',
  userInterfaceStyle: 'dark',
  backgroundColor: BG,
  android: {
    package: 'com.himkush1414.millis',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: NIGHT,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: ['VIBRATE'],
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  ios: {
    // iOS is not a target yet, but nothing here blocks it later.
    bundleIdentifier: 'com.himkush1414.millis',
    supportsTablet: true,
  },
  web: {
    // A single-page export: the game is fully client-side and offline.
    output: 'single',
    favicon: './assets/images/favicon.png',
    name: 'Millis',
    shortName: 'Millis',
    themeColor: BG,
    backgroundColor: BG,
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: NIGHT,
        image: './assets/images/splash-icon.png',
        imageWidth: 180,
      },
    ],
    ['expo-audio', { microphonePermission: false, enableBackgroundPlayback: false }],
    'expo-font',
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;

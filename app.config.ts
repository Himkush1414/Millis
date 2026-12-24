import type { ExpoConfig } from 'expo/config';

const BG = '#12103A';
/** The icon's night blue, so the icon opens into the splash. `brand.night` in src/theme/tokens.ts. */
const NIGHT = '#0D1138';

// The test shop hands out keys for free, so it must never be in a build for the store.
if (process.env.EAS_BUILD_PROFILE === 'production' && process.env.EXPO_PUBLIC_TEST_SHOP) {
  throw new Error('EXPO_PUBLIC_TEST_SHOP is set for a production build. Remove it from eas.json and from the EAS environment.');
}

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
    // No versionCode: EAS counts it (appVersionSource "remote" in eas.json).
    adaptiveIcon: {
      backgroundColor: NIGHT,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: ['android.permission.VIBRATE'],
    // Asked for by Expo's template and libraries, used by nothing in the game.
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    // There are no accounts: Android's own backup is what brings progress and keys to a new phone.
    allowBackup: true,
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
  extra: {
    // Which project on Expo's servers the builds belong to. Not a secret.
    eas: { projectId: 'f1d8db28-4263-44d5-8897-05cb1524e3f1' },
  },
};

export default config;

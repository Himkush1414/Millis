import { useFonts } from 'expo-font';
import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setGaze } from '@/characters/gaze';
import { Audio, useAudioSettingsSync } from '@/audio';
import { applyOrientationPolicy } from '@/stage/orientation';
import { startPurchases } from '@/store/purchases';
import { loadSave } from '@/store/store';
import { palette } from '@/theme/tokens';
import { FONT_MAP } from '@/ui/fonts';
import { Oops } from '@/ui/Oops';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AudioSync() {
  useAudioSettingsSync();
  return null;
}

/** expo-router shows this instead of a technical error page when a screen breaks. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => console.error('Millis: a screen broke', error), [error]);
  return (
    <SafeAreaProvider style={{ backgroundColor: palette.ink }}>
      <Oops
        onRetry={() => {
          router.replace('/menu');
          void retry();
        }}
      />
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_MAP);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void Promise.allSettled([loadSave().then(startPurchases), Audio.init(), applyOrientationPolicy()]).then(() => setReady(true));
  }, []);

  const go = (fontsLoaded || !!fontError) && ready;
  useEffect(() => {
    if (go) void SplashScreen.hideAsync().catch(() => undefined);
  }, [go]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.body.style.backgroundColor = palette.ink;
    document.body.style.overscrollBehavior = 'none';
  }, []);

  if (!go) return <View style={{ flex: 1, backgroundColor: palette.ink }} />;

  return (
    <SafeAreaProvider style={{ backgroundColor: palette.ink }}>
      {/* Observes touches (never captures them) so characters can glance at the last tap. */}
      <View style={{ flex: 1 }} onTouchStart={(e) => setGaze(e.nativeEvent.pageX, e.nativeEvent.pageY)}>
        <StatusBar style="light" />
        <AudioSync />
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: palette.ink } }} />
      </View>
    </SafeAreaProvider>
  );
}

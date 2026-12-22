/**
 * Screen background: the tier's gradient and one soft glow behind the top of the screen.
 * Static on purpose. It sets the tier's mood without moving, so the eye stays on the
 * game and the phone spends its frames on gameplay.
 */
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { TierTheme } from '@/theme/tokens';

export function Background({ theme, intensity = 1 }: { theme: TierTheme; intensity?: number; particles?: boolean }) {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={theme.bg} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="bgGlow" cx="50%" cy="0%" rx="75%" ry="45%">
            <Stop offset="0" stopColor={theme.primary} stopOpacity={0.16 * intensity} />
            <Stop offset="1" stopColor={theme.primary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#bgGlow)" />
      </Svg>
    </View>
  );
}

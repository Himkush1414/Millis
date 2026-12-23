/**
 * Screen background: the player's tier as a painted place, full bleed. Static on purpose:
 * it sets the mood without moving, and the phone spends its frames elsewhere.
 * Haze at the horizon and darker edges give it depth and keep the eye in the middle.
 * `dim` lays indigo over it for screens that are mostly cards and text.
 */
import { LinearGradient as Fade } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Light } from '@/fx/Light';
import { palette, withAlpha, type TierTheme } from '@/theme/tokens';
import { GROUND, SCENERY } from './scenery';

/** Where the ground line sits, as a fraction of the screen height. */
export const GROUND_AT = 0.66;

export const Background = memo(function Background({ theme, dim = 0 }: { theme: TierTheme; dim?: number }) {
  const { width, height } = useWindowDimensions();
  const { Art, sky, floor } = SCENERY[theme.id];
  // Wide enough to fill the width, tall enough that the sky art reaches the top.
  const scale = Math.max(width / 900, height / 2100) * (width > height ? 0.62 : 1);
  const x = 450 - width / 2 / scale;
  const y = GROUND - (height * GROUND_AT) / scale;
  const w = width / scale;
  const h = height / scale;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: floor }]}>
      <Svg width={width} height={height} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`tier-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="1" stopColor={sky[1]} />
          </LinearGradient>
        </Defs>
        <Rect x={x} y={y} width={w} height={h * GROUND_AT + 40} fill={`url(#tier-${theme.id})`} />
        <Art />
      </Svg>
      <Haze color={sky[1]} />
      {dim > 0 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.ink, opacity: dim }]} /> : null}
    </View>
  );
});

/** Air in front of the far hills, a calmer foreground, and quiet corners. Static. */
export function Haze({ color }: { color: string }) {
  return (
    <>
      <Fade colors={[withAlpha(color, 0), withAlpha(color, 0.38), withAlpha(color, 0)]} locations={[0.38, 0.62, 0.74]} style={StyleSheet.absoluteFill} />
      <Fade colors={[withAlpha(palette.ink, 0.28), withAlpha(palette.ink, 0), withAlpha(palette.ink, 0), withAlpha(palette.ink, 0.5)]} locations={[0, 0.25, 0.66, 1]} style={StyleSheet.absoluteFill} />
      <Light kind="vignette" color={palette.ink} opacity={0.6} style={{ left: 0, top: 0, width: '100%', height: '100%' }} />
    </>
  );
}

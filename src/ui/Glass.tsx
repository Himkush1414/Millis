import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { palette, radius, withAlpha } from '@/theme/tokens';

/** A frosted glass panel: translucent fill, hairline border, top sheen. */
export function Glass({ children, style, tint, padded = true, strong }: { children?: ReactNode; style?: StyleProp<ViewStyle>; tint?: string; padded?: boolean; strong?: boolean }) {
  return (
    <View style={[styles.panel, strong && styles.strong, tint ? { borderColor: withAlpha(tint, 0.35) } : null, padded && styles.padded, style]}>
      <LinearGradient
        pointerEvents="none"
        colors={[tint ? withAlpha(tint, 0.14) : 'rgba(255,255,255,0.09)', 'rgba(255,255,255,0.0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: palette.glass,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: palette.stroke,
    overflow: 'hidden',
  },
  strong: { backgroundColor: 'rgba(16,18,34,0.82)' },
  padded: { padding: 18 },
});

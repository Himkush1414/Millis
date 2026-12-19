import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, withAlpha } from '@/theme/tokens';

/**
 * A surface: a calm, nearly solid panel with a hairline edge. A tint only colours the edge,
 * to tie a card to its game or tier; it never floods the panel.
 */
export function Glass({ children, style, tint, padded = true, strong }: { children?: ReactNode; style?: StyleProp<ViewStyle>; tint?: string; padded?: boolean; strong?: boolean }) {
  return <View style={[styles.panel, strong && styles.strong, tint ? { borderColor: withAlpha(tint, 0.28) } : null, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: 'rgba(17,19,32,0.78)',
    borderRadius: radius.lg - 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },
  strong: { backgroundColor: 'rgba(15,17,29,0.96)' },
  padded: { padding: 20 },
});

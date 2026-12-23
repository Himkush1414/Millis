import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { EDGE, palette, withAlpha } from '@/theme/tokens';

/**
 * A panel: one calm colour with a fine light edge. `tint` colours that edge, to tie a card to its
 * game or tier.
 */
export function Card({ children, style, tint, padded = true }: { children?: ReactNode; style?: StyleProp<ViewStyle>; tint?: string; padded?: boolean }) {
  return <View style={[styles.card, tint ? { borderColor: withAlpha(tint, 0.7) } : null, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderRadius: 22, borderWidth: 1, borderColor: EDGE.panel, overflow: 'hidden' },
  padded: { padding: 20 },
});

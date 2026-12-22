import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { palette, radius } from '@/theme/tokens';

/**
 * A raised panel: one solid colour with a darker lip underneath, like the game pieces.
 * `tint` draws a coloured frame, to tie a card to its game or tier.
 */
export function Card({ children, style, tint, padded = true }: { children?: ReactNode; style?: StyleProp<ViewStyle>; tint?: string; padded?: boolean }) {
  return <View style={[styles.card, tint ? { borderWidth: 3, borderBottomWidth: 7, borderColor: tint } : null, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderRadius: radius.lg, borderBottomWidth: 6, borderColor: palette.lip, overflow: 'hidden' },
  padded: { padding: 20 },
});

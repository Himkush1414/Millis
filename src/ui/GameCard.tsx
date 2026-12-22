/** A game shown by its own painted world: used for "next up", the intro and the level map. */
import type { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import type { GameDef, InputKind } from '@/games/kit/types';
import { SceneView } from '@/games/scenes';
import { fonts, palette } from '@/theme/tokens';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

const INPUT: Record<InputKind, { icon: IconName; label: string }> = {
  tap: { icon: 'tap', label: 'Tap' },
  hold: { icon: 'hold', label: 'Hold' },
  drag: { icon: 'drag', label: 'Drag' },
  swipe: { icon: 'swipe', label: 'Swipe' },
  'multi-touch': { icon: 'two', label: 'Two fingers' },
  audio: { icon: 'ear', label: 'Listen' },
};

/** What your hand will do, before the words. */
export function InputChips({ def }: { def: GameDef }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {def.inputs.map((k) => (
        <View key={k} style={styles.chip}>
          <Icon name={INPUT[k].icon} size={18} />
          <AppText variant="small" style={{ fontFamily: fonts.bodyBold }}>{INPUT[k].label}</AppText>
        </View>
      ))}
    </View>
  );
}

export function GameCard({ def, width, kicker, right, children, bannerHeight = 104 }: { def: GameDef; width: number; kicker: string; right?: ReactNode; children?: ReactNode; bannerHeight?: number }) {
  const scale = (width / 900) * 0.86;
  return (
    <Card padded={false}>
      <View style={{ height: bannerHeight, overflow: 'hidden' }}>
        <SceneView id={def.id} width={width} height={bannerHeight} stageX={(width - 900 * scale) / 2} stageY={bannerHeight / 2 - 560 * scale} scale={scale} />
        <LinearGradient colors={['rgba(18,16,58,0)', 'rgba(18,16,58,0.82)']} style={StyleSheet.absoluteFill} />
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <AppText variant="small" sign style={{ fontFamily: fonts.bodyBold }}>{kicker}</AppText>
            <AppText variant="title" sign numberOfLines={1}>{def.title}</AppText>
          </View>
          {right}
        </View>
      </View>
      <View style={{ padding: 16, gap: 10 }}>
        <AppText variant="heading">{def.rule}</AppText>
        {children}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  banner: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingBottom: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 12, backgroundColor: palette.surfaceHi },
});

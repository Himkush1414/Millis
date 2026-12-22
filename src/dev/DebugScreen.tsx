/** Developer menu: jump to a level, grant keys, look at the cast. Never in a production bundle. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import type { CastId } from '@/engine/progress';
import { TIERS } from '@/engine/tiers';
import { gameForLevel, GAMES } from '@/games/registry';
import { debugGrantKeys, debugReach } from '@/store/actions';
import { palette, radius } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const EXPR: Expression[] = ['idle', 'cheer', 'wow', 'hype', 'sad', 'determined'];

export default function DebugScreen() {
  const [cast, setCast] = useState<CastId>('milli');
  return (
    <Screen title="Debug" subtitle={`Dev only · ${GAMES.length} games`} wide>
      <Glass style={{ gap: 10 }}>
        <AppText variant="heading">Jump to level</AppText>
        <View style={styles.wrap}>
          {Array.from({ length: 50 }, (_, i) => i + 1).map((l) => (
            <Pressable key={l} onPress={() => router.push({ pathname: '/play', params: { start: String(l) } })} style={styles.lvl} accessibilityLabel={`Play level ${l}`}>
              <AppText variant="mono">{l}</AppText>
              <AppText variant="micro" color={palette.textMute} numberOfLines={1}>{gameForLevel(l).id}</AppText>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button label="+5 keys" size="sm" variant="secondary" onPress={() => debugGrantKeys(5)} />
          {TIERS.map((t) => (
            <Button key={t.id} label={`Reach ${t.firstLevel}`} size="sm" variant="secondary" onPress={() => debugReach(t.firstLevel)} />
          ))}
          <Button label="Reach 50" size="sm" variant="secondary" onPress={() => debugReach(50)} />
        </View>
      </Glass>
      <Glass style={{ gap: 10 }}>
        <AppText variant="heading">Characters</AppText>
        <View style={styles.wrap}>
          {CAST_ORDER.map((id) => (
            <Button key={id} label={id} size="sm" variant={id === cast ? 'primary' : 'secondary'} onPress={() => setCast(id)} />
          ))}
        </View>
        <View style={styles.wrap}>
          {EXPR.map((e) => (
            <View key={e} style={{ alignItems: 'center' }}>
              <Character id={cast} expression={e} size={110} />
              <AppText variant="micro" color={palette.textDim}>{e}</AppText>
            </View>
          ))}
        </View>
      </Glass>
      <Button label="Listen to every sound" icon="bolt" variant="secondary" onPress={() => router.push('/audition')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lvl: { width: 72, height: 52, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.stroke, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.glass },
});

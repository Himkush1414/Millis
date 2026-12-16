/** Developer-only debug menu (hidden in production builds via __DEV__). */
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Audio, type SoundName } from '@/audio';
import { SOUNDS } from '@/audio/manifest';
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

export default function Debug() {
  const [cast, setCast] = useState<CastId>('milli');
  const [filter, setFilter] = useState('ui');
  if (!__DEV__) return <Redirect href="/menu" />;
  const sounds = (Object.keys(SOUNDS) as SoundName[]).filter((n) => n.startsWith(filter) || (filter === 'g_' && n.startsWith('g_')));
  return (
    <Screen title="Debug" subtitle={`Dev only · ${GAMES.length} games registered`} wide>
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
      <Glass style={{ gap: 10 }}>
        <AppText variant="heading">Sounds</AppText>
        <View style={styles.wrap}>
          {['ui', 'level', 'music', 'stinger', 'milestone', 'voice', 'g_', 'key', 'revive', 'beyond', 'ultimate', 'splash'].map((f) => (
            <Button key={f} label={f} size="sm" variant={f === filter ? 'primary' : 'secondary'} onPress={() => setFilter(f)} sound={null} />
          ))}
        </View>
        <View style={styles.wrap}>
          {sounds.map((n) => (
            <Pressable key={n} onPress={() => (n.startsWith('music_') ? Audio.music(n.replace('music_', '').replace('_layer', '') as never, n.endsWith('_layer')) : Audio.play(n))} style={styles.snd}>
              <AppText variant="micro">{n}</AppText>
            </Pressable>
          ))}
        </View>
        <Button label="Stop music" size="sm" variant="secondary" onPress={() => Audio.music(null)} />
      </Glass>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lvl: { width: 72, height: 52, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.stroke, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.glass },
  snd: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.stroke, backgroundColor: palette.glass },
});

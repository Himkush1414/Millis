/** Plays every sound in the game, each game's round as it is heard in play, and every haptic. */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Audio, type MusicTrack, type SoundName } from '@/audio';
import { haptic, type HapticEvent } from '@/audio/haptics';
import { SOUNDS } from '@/audio/manifest';
import { tierFor } from '@/engine/tiers';
import { GAMES } from '@/games/registry';
import { palette, radius } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const NAMES = Object.keys(SOUNDS) as SoundName[];
const TRACKS: { label: string; track: MusicTrack; layer?: boolean }[] = [
  { label: 'Menu', track: 'menu' }, { label: 'Warm-up', track: 'calm' }, { label: 'Rising', track: 'rising' },
  { label: 'Beast', track: 'beast' }, { label: 'Legendary', track: 'legendary' }, { label: 'Beyond', track: 'legendary', layer: true },
];
const HAPTICS: HapticEvent[] = ['tap', 'close', 'hit', 'streak', 'fail', 'clear'];
const GROUPS: { title: string; names: SoundName[] }[] = [
  { title: 'Interface', names: NAMES.filter((n) => /^(ui|countdown|breather)_/.test(n)) },
  { title: 'Hits and streak', names: NAMES.filter((n) => /^(streak_|near_miss|blazing)/.test(n)) },
  { title: 'Voices', names: NAMES.filter((n) => n.startsWith('voice_')) },
  { title: 'Moments', names: NAMES.filter((n) => !/^(ui|countdown|breather|streak|near|blazing|voice|g|music)(_|$)/.test(n)) },
];

function Chip({ label, onPress, on }: { label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.chip, on && { borderColor: palette.gold }]}>
      <AppText variant="small">{label}</AppText>
    </Pressable>
  );
}

export default function AuditionScreen() {
  const [playing, setPlaying] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  /** Eight hits, one near miss, one blazing, then a mistake. */
  const round = (id: string) => {
    clear();
    const at = (ms: number, name: string, gain = 1) => {
      if (name in SOUNDS) timers.current.push(setTimeout(() => Audio.play(name as SoundName, gain), ms));
    };
    for (let i = 0; i < 8; i++) {
      at(i * 650, `g_${id}_cue`, 0.7);
      at(i * 650 + 300, `g_${id}_ok`, i === 3 ? 0.6 : 0.9);
      at(i * 650 + 300, i === 3 ? 'near_miss' : `streak_${i}`, 0.45 + i * 0.07);
      if (i === 6) at(i * 650 + 300, 'blazing');
    }
    at(8 * 650, `g_${id}_cue`, 0.7);
    at(8 * 650 + 400, `g_${id}_miss`);
  };

  return (
    <Screen title="Sounds" subtitle={`${NAMES.length} files · dev only`} wide>
      <Glass style={styles.card}>
        <AppText variant="heading">Music</AppText>
        <View style={styles.wrap}>
          {TRACKS.map((t, i) => (
            <Chip key={t.label} label={t.label} on={playing === i} onPress={() => { Audio.music(t.track, t.layer); setPlaying(i); }} />
          ))}
          <Chip label="Stop" onPress={() => { Audio.music(null); setPlaying(-1); }} />
        </View>
      </Glass>
      <Glass style={styles.card}>
        <AppText variant="heading">Haptics</AppText>
        <View style={styles.wrap}>{HAPTICS.map((h) => <Chip key={h} label={h} onPress={() => haptic(h)} />)}</View>
      </Glass>
      {GROUPS.map((g) => (
        <Glass key={g.title} style={styles.card}>
          <AppText variant="heading">{g.title}</AppText>
          <View style={styles.wrap}>{g.names.map((n) => <Chip key={n} label={n} onPress={() => Audio.play(n)} />)}</View>
        </Glass>
      ))}
      <Glass style={styles.card}>
        <AppText variant="heading">Games</AppText>
        {GAMES.map((g, i) => (
          <View key={g.id} style={styles.game}>
            <AppText variant="small" style={{ width: 170 }}>{`${i + 1}  ${g.title}`}</AppText>
            {NAMES.filter((n) => n.startsWith(`g_${g.id}_`)).map((n) => <Chip key={n} label={n.slice(g.id.length + 3)} onPress={() => Audio.play(n)} />)}
            <Button label="Round" size="sm" variant="secondary" sound={null} accessibilityLabel={`Play a round of ${g.title}, ${tierFor(i + 1).name}`} onPress={() => round(g.id)} />
          </View>
        ))}
      </Glass>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  game: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.stroke, backgroundColor: palette.glass },
});

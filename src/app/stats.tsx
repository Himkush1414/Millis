/** Stats: your reaction profile, compared (approximately) with typical human figures. */
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { TITLES } from '@/engine/progress';
import { compareRt } from '@/engine/timing';
import { GAMES } from '@/games/registry';
import { useSave } from '@/store/store';
import { palette, radius, withAlpha } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { useTierTheme } from '@/ui/ThemeContext';
import { plural } from '@/engine/plural';

const BENCHMARKS = [
  { label: 'Elite sprinter (start gun)', ms: 160 },
  { label: 'Average simple visual reaction', ms: 220 },
  { label: 'Average choice reaction', ms: 350 },
];

function fmtTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
}

export default function Stats() {
  const s = useSave((x) => x.stats);
  const p = useSave((x) => x.progress);
  const theme = useTierTheme();
  const avg = s.rtCount ? s.rtSum / s.rtCount : null;
  const cmp = s.bestRt !== null ? compareRt(s.bestRt) : null;
  const maxMs = 500;
  const bars = [...BENCHMARKS, ...(avg !== null ? [{ label: 'Your average', ms: avg, you: true }] : []), ...(s.bestRt !== null ? [{ label: 'Your best', ms: s.bestRt, you: true }] : [])]
    .sort((a, b) => a.ms - b.ms) as { label: string; ms: number; you?: boolean }[];
  const reasons = Object.entries(s.failReasons).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <Screen title="Stats" subtitle="Everything is stored on this device only">
      <Glass strong tint={theme.primary} style={{ alignItems: 'center', gap: 4 }}>
        <AppText variant="label" color={palette.textDim}>Best reaction</AppText>
        <AppText variant="monoBig" style={{ fontSize: 56, lineHeight: 62 }} color={theme.primary} glow={theme.primary}>
          {s.bestRt !== null ? Math.round(s.bestRt) : '—'}<AppText variant="mono" color={palette.textDim}> ms</AppText>
        </AppText>
        {cmp ? <AppText variant="small" color={palette.textDim} align="center">{cmp.label} · approximate</AppText> : <AppText variant="small" color={palette.textDim}>Play a level to measure yourself.</AppText>}
        {p.titles.length ? <AppText variant="label" color={palette.gold} style={{ marginTop: 6 }}>{p.titles.map((t) => TITLES[t].name).join(' · ')}</AppText> : null}
      </Glass>

      <View style={styles.grid}>
        <Tile label="Average" value={avg !== null ? `${Math.round(avg)} ms` : '—'} />
        <Tile label="Highest level" value={`${p.highestReached}`} />
        <Tile label="Levels cleared" value={`${s.levelsCleared}`} />
        <Tile label="Reactions" value={s.reactions.toLocaleString()} />
        <Tile label="Runs" value={`${s.runs}`} />
        <Tile label="Best run" value={plural(s.bestRunLevels, 'level')} />
        <Tile label="Mistakes" value={`${s.mistakes}`} />
        <Tile label="Revives" value={`${s.revivesUsed}`} />
        <Tile label="Play time" value={fmtTime(s.playTimeMs)} />
      </View>

      <Glass style={{ gap: 10 }}>
        <AppText variant="heading">You vs. typical humans</AppText>
        <AppText variant="caption" color={palette.textMute}>Approximate population figures from reaction-time research. Your numbers include device latency.</AppText>
        {bars.map((b, i) => (
          <Animated.View key={b.label + i} entering={FadeInUp.delay(i * 60)} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="small" color={b.you ? theme.primary : palette.textDim}>{b.label}</AppText>
              <AppText variant="mono" color={b.you ? theme.primary : palette.textDim}>{Math.round(b.ms)} ms</AppText>
            </View>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${Math.min(100, (b.ms / maxMs) * 100)}%`, backgroundColor: b.you ? theme.primary : withAlpha('#FFFFFF', 0.25) }]} />
            </View>
          </Animated.View>
        ))}
      </Glass>

      {reasons.length ? (
        <Glass style={{ gap: 8 }}>
          <AppText variant="heading">What trips you up</AppText>
          {reasons.map(([r, n]) => (
            <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="small" color={palette.textDim} style={{ flex: 1 }}>{r}</AppText>
              <AppText variant="mono">{n}×</AppText>
            </View>
          ))}
        </Glass>
      ) : null}

      <Glass style={{ gap: 8 }}>
        <AppText variant="heading">Per game</AppText>
        {GAMES.filter((g) => s.perGame[g.id]).map((g) => {
          const st = s.perGame[g.id];
          if (!st) return null;
          return (
            <View key={g.id} style={styles.row}>
              <AppText variant="mono" color={palette.textMute} style={{ width: 30 }}>{g.level}</AppText>
              <AppText variant="small" style={{ flex: 1 }} numberOfLines={1}>{g.title}</AppText>
              <AppText variant="caption" color={palette.textDim} style={{ width: 70 }}>{st.clears}/{st.plays} clr</AppText>
              <AppText variant="mono" color={theme.primary} style={{ width: 64, textAlign: 'right' }}>{st.bestRt !== null ? `${Math.round(st.bestRt)}` : '—'}</AppText>
            </View>
          );
        })}
        {Object.keys(s.perGame).length === 0 ? <AppText variant="small" color={palette.textMute}>No games played yet.</AppText> : null}
      </Glass>
    </Screen>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <AppText variant="micro" color={palette.textMute}>{label.toUpperCase()}</AppText>
      <AppText variant="mono" style={{ fontSize: 18 }}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '31%', flexGrow: 1, padding: 12, borderRadius: radius.md, backgroundColor: palette.glass, borderWidth: 1, borderColor: palette.stroke, gap: 4 },
  track: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
});

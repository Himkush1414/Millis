/** Stats: how fast you are, next to typical people, then every game with your best. */
import { StyleSheet, View } from 'react-native';
import { TITLES } from '@/engine/progress';
import { compareRt } from '@/engine/timing';
import { SCENES } from '@/games/scenes';
import { GAMES } from '@/games/registry';
import { useSave } from '@/store/store';
import { fonts, numeral, palette } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

/** Rough population figures, shown as rough. */
const PEOPLE = [
  { label: 'Sprinter at the gun', ms: 160 },
  { label: 'Most people, one light', ms: 220 },
  { label: 'Most people, choosing', ms: 350 },
];

function fmtTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${m % 60} m` : `${m} min`;
}

export default function Stats() {
  const s = useSave((x) => x.stats);
  const p = useSave((x) => x.progress);
  const avg = s.rtCount ? s.rtSum / s.rtCount : null;
  const cmp = s.bestRt !== null ? compareRt(s.bestRt) : null;
  const bars = [
    ...PEOPLE.map((b) => ({ ...b, you: false })),
    ...(avg !== null ? [{ label: 'Your average', ms: avg, you: true }] : []),
    ...(s.bestRt !== null ? [{ label: 'Your best', ms: s.bestRt, you: true }] : []),
  ].sort((a, b) => a.ms - b.ms);
  const maxMs = Math.max(400, ...bars.map((b) => b.ms));
  const reasons = Object.entries(s.failReasons).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const played = GAMES.filter((g) => s.perGame[g.id]);

  return (
    <Screen title="Stats">
      <Card style={{ alignItems: 'center', gap: 2 }}>
        <AppText variant="heading" color={palette.textDim}>Best reaction</AppText>
        {s.bestRt !== null ? (
          <AppText style={{ ...numeral, fontSize: 64, lineHeight: 72 }} color={palette.gold}>
            {Math.round(s.bestRt)}
            <AppText variant="title" color={palette.gold}> ms</AppText>
          </AppText>
        ) : null}
        <AppText variant="body" align="center">{cmp ? cmp.label : 'Play a level and your time shows up here.'}</AppText>
        {p.titles.map((t) => (
          <View key={t} style={styles.title}>
            <Icon name="trophy" size={20} color={palette.gold} />
            <AppText variant="heading" color={palette.gold}>{TITLES[t].name}</AppText>
          </View>
        ))}
      </Card>

      <View style={styles.grid}>
        <Tile icon="timer" label="Average" value={avg !== null ? `${Math.round(avg)} ms` : null} empty="After a level" />
        <Tile icon="flag" label="Highest level" value={`${p.highestReached}`} />
        <Tile icon="target" label="Hits" value={s.reactions.toLocaleString()} />
        <Tile icon="play" label="Time played" value={s.playTimeMs >= 60000 ? fmtTime(s.playTimeMs) : null} empty="Under a minute" />
      </View>

      <Card style={{ gap: 12 }}>
        <AppText variant="title">You and other humans</AppText>
        {bars.map((b, i) => (
          <View key={b.label + i} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="body" style={b.you && { fontFamily: fonts.bodyBold }} color={b.you ? palette.gold : palette.text}>{b.label}</AppText>
              <AppText variant="body" style={{ ...numeral }} color={b.you ? palette.gold : palette.text}>{Math.round(b.ms)} ms</AppText>
            </View>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${(b.ms / maxMs) * 100}%`, backgroundColor: b.you ? palette.gold : '#7D88D9' }]} />
            </View>
          </View>
        ))}
        <AppText variant="small" color={palette.textDim}>Other people&apos;s numbers are approximate. Yours include your phone&apos;s own delay.</AppText>
      </Card>

      {reasons.length ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="title">What gets you</AppText>
          {reasons.map(([r, n]) => (
            <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <AppText variant="body" style={{ flex: 1 }}>{r}</AppText>
              <AppText variant="body" style={{ ...numeral }}>{n === 1 ? 'once' : `${n} times`}</AppText>
            </View>
          ))}
        </Card>
      ) : null}

      {played.length ? (
        <Card style={{ gap: 4 }}>
          <AppText variant="title" style={{ marginBottom: 6 }}>Best time by game</AppText>
          {played.map((g) => {
            const best = s.perGame[g.id]?.bestRt;
            const cleared = (s.perGame[g.id]?.clears ?? 0) > 0;
            return (
              <View key={g.id} style={styles.row}>
                <View style={[styles.swatch, { backgroundColor: SCENES[g.id]?.sky[1] }]}>
                  <AppText style={{ ...numeral, fontSize: 15, lineHeight: 19 }}>{g.level}</AppText>
                </View>
                <AppText variant="body" style={{ flex: 1, fontFamily: fonts.bodyBold }} numberOfLines={1}>{g.title}</AppText>
                {best != null ? (
                  <AppText variant="body" style={{ ...numeral }}>{Math.round(best)} ms</AppText>
                ) : (
                  <AppText variant="small" color={palette.textDim}>{cleared ? 'Cleared' : 'Not yet'}</AppText>
                )}
              </View>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

/** An empty value is quiet and says what will fill it, so it never competes with a real one. */
function Tile({ icon, label, value, empty = 'Not yet' }: { icon: IconName; label: string; value: string | null; empty?: string }) {
  return (
    <Card style={styles.tile}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Icon name={icon} size={18} color={palette.textDim} />
        <AppText variant="small" color={palette.textDim}>{label}</AppText>
      </View>
      {value !== null ? <AppText style={{ ...numeral, fontSize: 24, lineHeight: 29 }} numberOfLines={1}>{value}</AppText> : <AppText variant="small" style={{ lineHeight: 29 }} numberOfLines={1}>{empty}</AppText>}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '46%', flexGrow: 1, paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  track: { height: 12, borderRadius: 6, backgroundColor: palette.lip, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  swatch: { width: 38, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});

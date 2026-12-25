/**
 * The journey: five chapters, fifty levels, read from the top. Every row is a stretch between two
 * checkpoints, and the first column is the checkpoints, so the picture says the one rule that
 * matters: a miss takes you back to the start of the row. Under a cleared level is your best time.
 *
 * It opens on your row. Tap a level to see its game; the button starts from the nearest checkpoint.
 */
import { router } from 'expo-router';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Appear } from '@/anim/motion';
import { Audio } from '@/audio';
import { Portrait } from '@/characters/Character';
import { isCheckpoint, retryLevelFor, type CastId } from '@/engine/progress';
import { isRelief } from '@/engine/difficulty';
import { tierFor, type TierId, type TierInfo } from '@/engine/tiers';
import { Light } from '@/fx/Light';
import { gameForLevel } from '@/games/registry';
import { contentWidth } from '@/stage/layout';
import { useScreen, Zoom } from '@/stage/zoom';
import { useSave } from '@/store/store';
import { EDGE, fonts, mix, numeral, numeralSoft, palette, tierThemes, withAlpha } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button } from '@/ui/Button';
import { GameCard } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { CHAPTERS, GAP, HEAD, heightOf, offsetOf, reactIn, ROW } from '@/ui/chapters';
import { Journey } from '@/ui/Progress';
import { Header, KeyCount } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { TierThemeContext } from '@/ui/ThemeContext';

const NODE = 46;
/** The two levels that end something. */
const FINALES: ReadonlySet<number> = new Set([30, 50]);

/** Who keeps each chapter. */
const KEEPER: Record<TierId, CastId> = { warmup: 'ohm', rising: 'milli', beast: 'surge', legendary: 'zenith', beyond: 'zenith' };

type State = 'cleared' | 'here' | 'locked';

const Node = memo(function Node({ level, state, selected, best, joined, onPick }: { level: number; state: State; selected: boolean; best: number | null; joined: boolean; onPick: (l: number) => void }) {
  const theme = tierThemes[tierFor(level).id];
  const cp = isCheckpoint(level);
  const open = state !== 'locked';
  const r = cp ? 14 : NODE / 2;
  const face = state === 'here' ? palette.white : open ? mix(theme.primary, palette.ink, 0.12) : 'rgba(255,255,255,0.03)';
  return (
    <View style={styles.cell}>
      {joined ? <View style={[styles.join, { backgroundColor: open ? withAlpha(theme.primary, 0.7) : 'rgba(255,255,255,0.12)' }]} /> : null}
      {state === 'here' ? <Light kind="glow" color={theme.primary} opacity={0.75} style={styles.glow} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`Level ${level}, ${gameForLevel(level).title}${cp ? ', checkpoint' : ''}${FINALES.has(level) ? ', a finale' : ''}, ${state === 'cleared' ? `cleared${best !== null ? `, best ${best} milliseconds` : ''}` : state === 'here' ? 'you are here' : 'locked'}`}
        onPress={() => onPick(level)}
        hitSlop={5}
        style={{ width: NODE, height: NODE }}
      >
        <View style={[styles.node, { borderRadius: r, backgroundColor: face, borderColor: selected ? palette.white : open ? withAlpha(palette.white, 0.35) : EDGE.panel, borderWidth: selected ? 2.5 : 1 }]}>
          <AppText style={styles.number} color={state === 'here' ? palette.ink : open ? theme.onPrimary : palette.textMute}>{level}</AppText>
        </View>
        {cp ? (
          <View style={styles.flag}>
            <Icon name={FINALES.has(level) ? 'trophy' : 'flag'} size={12} color={open || FINALES.has(level) ? palette.gold : palette.textMute} />
          </View>
        ) : null}
      </Pressable>
      <AppText style={styles.best} color={state === 'here' ? palette.white : palette.textDim} numberOfLines={1}>{state === 'here' ? 'Now' : best !== null ? `${best}` : ' '}</AppText>
    </View>
  );
});

const Chapter = memo(function Chapter({ tier, rows, n, picked, reached, cleared, met, bests, onPick }: {
  tier: TierInfo; rows: (number | null)[][]; n: number; picked: number | null; reached: number; cleared: number; met: boolean; bests: Record<number, number>; onPick: (l: number) => void;
}) {
  const theme = tierThemes[tier.id];
  const total = tier.lastLevel - tier.firstLevel + 1;
  const done = Math.max(0, Math.min(total, cleared - tier.firstLevel + 1));
  const open = reached >= tier.firstLevel;
  const [first, last] = reactIn(tier);
  return (
    <View style={[styles.chapter, { height: heightOf(rows.length), borderColor: open ? withAlpha(theme.primary, 0.35) : EDGE.panel }]}>
      <LinearGradient colors={[withAlpha(theme.primary, open ? 0.32 : 0.1), withAlpha(theme.primary, open ? 0.08 : 0.03), withAlpha(theme.primary, 0)]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <AppText variant="small" color={open ? theme.primary : palette.textMute} style={{ fontFamily: fonts.bodyBold }}>Chapter {n}</AppText>
          <AppText variant="title" color={open ? palette.text : palette.textDim} numberOfLines={1}>{tier.name}</AppText>
          <View style={styles.pace} accessible accessibilityLabel={`From ${first} down to ${last} seconds to react`}>
            <Icon name="timer" size={13} color={open ? palette.textDim : palette.textMute} />
            <AppText variant="caption" color={open ? palette.textDim : palette.textMute} numberOfLines={1}>{first === last ? `${first} s to react` : `${first} to ${last} s to react`}</AppText>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText style={styles.count} color={open ? palette.text : palette.textMute}>{done}<AppText style={styles.of} color={palette.textDim}>/{total}</AppText></AppText>
          {tier.breather ? null : <AppText variant="caption" color={palette.textDim}>No breaks</AppText>}
        </View>
        <Portrait id={KEEPER[tier.id]} size={50} silhouette={!met} ring={open ? withAlpha(theme.primary, 0.8) : undefined} />
      </View>
      {rows.map((row) => (
        <View key={row.find((l) => l !== null)} style={styles.row}>
          {row.map((level, i) => (level === null ? <View key={`e${i}`} style={styles.cell} /> : (
            <Node
              key={level}
              level={level}
              state={level <= cleared ? 'cleared' : level === reached ? 'here' : level < reached ? 'cleared' : 'locked'}
              selected={level === picked}
              best={bests[level] ?? null}
              joined={i > 0 && row[i - 1] !== null}
              onPick={onPick}
            />
          )))}
        </View>
      ))}
    </View>
  );
});

export default function LevelMap() {
  const reached = useSave((s) => s.progress.highestReached);
  return (
    <View style={{ flex: 1, backgroundColor: palette.ink }}>
      <Background theme={tierThemes[tierFor(reached).id]} dim={0.62} />
      <Zoom>
        <Trail />
      </Zoom>
    </View>
  );
}

function Trail() {
  const p = useSave((s) => s.progress);
  const perGame = useSave((s) => s.stats.perGame);
  const { width, height, insets } = useScreen();
  const cw = contentWidth(width);
  const [picked, setPicked] = useState(p.highestReached);
  const list = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const start = retryLevelFor(Math.min(picked, p.highestReached));
  const locked = picked > p.highestReached;
  const theme = tierThemes[tierFor(picked).id];
  const def = gameForLevel(picked);
  const bests = useMemo(() => {
    const out: Record<number, number> = {};
    for (let l = 1; l <= p.highestReached; l++) {
      const best = perGame?.[gameForLevel(l).id]?.bestRt;
      if (best != null) out[l] = Math.round(best);
    }
    return out;
  }, [perGame, p.highestReached]);
  const best = bests[picked];

  const pick = useCallback((l: number) => {
    Audio.play('ui_tap');
    setPicked(l);
  }, []);
  /** Your row, a little above the middle, on the first layout only. */
  const place = () => {
    if (placed.current) return;
    placed.current = true;
    list.current?.scrollTo({ y: Math.max(0, 76 + offsetOf(p.highestReached) - height * 0.26), animated: false });
  };

  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <View style={{ width: cw, alignSelf: 'center' }}>
          <Header title="Levels" right={<KeyCount keys={p.keys} />} />
        </View>
        <ScrollView ref={list} onContentSizeChange={place} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: cw, alignSelf: 'center', paddingBottom: 20 }}>
          <View style={{ height: 76, gap: 8, justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <AppText variant="heading">{p.highestCleared} of 50 cleared</AppText>
              {cw > 360 ? <AppText variant="small" color={palette.textDim}>A row starts at a checkpoint</AppText> : null}
            </View>
            <Journey cleared={p.highestCleared} here={p.highestReached} />
          </View>
          <View style={{ gap: GAP }}>
            {CHAPTERS.map(({ tier, rows }, i) => (
              <Chapter
                key={tier.id}
                tier={tier}
                rows={rows}
                n={i + 1}
                picked={picked >= tier.firstLevel && picked <= tier.lastLevel ? picked : null}
                reached={p.highestReached}
                cleared={p.highestCleared}
                met={p.unlockedCast.includes(KEEPER[tier.id])}
                bests={bests}
                onPick={pick}
              />
            ))}
          </View>
        </ScrollView>

        <View style={{ width: cw, alignSelf: 'center', paddingBottom: Math.max(insets.bottom, 10), paddingTop: 8 }}>
          <Appear key={picked} from="none">
            <GameCard
              def={def}
              width={cw}
              bannerHeight={68}
              kicker={`Level ${picked}${isRelief(picked) ? ', an easier one' : FINALES.has(picked) ? ', a finale' : ''}`}
              right={locked ? <Icon name="lock" size={22} /> : best !== undefined ? <AppText sign style={{ ...numeral, fontSize: 18, lineHeight: 24 }}>{best} ms</AppText> : null}
            >
              {locked ? (
                <AppText variant="small" color={palette.textDim}>Clear level {picked - 1} to open it.</AppText>
              ) : (
                <Button label={`Play from level ${start}`} icon="play" variant="gold" onPress={() => router.push({ pathname: '/play', params: { start: String(start) } })} />
              )}
            </GameCard>
          </Appear>
        </View>
      </View>
    </TierThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  chapter: { borderRadius: 22, borderWidth: 1, backgroundColor: 'rgba(16,14,52,0.72)', overflow: 'hidden' },
  head: { height: HEAD, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  count: { ...numeral, fontSize: 19, lineHeight: 24 },
  of: { ...numeralSoft, fontSize: 14 },
  pace: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  row: { height: ROW, flexDirection: 'row', paddingHorizontal: 12 },
  cell: { flex: 1, alignItems: 'center' },
  join: { position: 'absolute', top: NODE / 2 - 1, height: 2, left: '-50%', right: '50%', marginHorizontal: NODE / 2 },
  glow: { top: NODE / 2 - 56, width: 112, height: 112 },
  node: { width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center' },
  number: { ...numeral, fontSize: 18, lineHeight: 23 },
  flag: { position: 'absolute', right: -7, top: -7, width: 22, height: 22, borderRadius: 11, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' },
  best: { ...numeralSoft, fontSize: 12, lineHeight: 17, marginTop: 3 },
});

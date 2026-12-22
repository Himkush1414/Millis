/**
 * Level map: one path that climbs through the five tiers, level 1 at the bottom. It opens
 * where you are, with Milli on your level. Tap a level to see its game; the button starts
 * from the nearest checkpoint you have reached.
 *
 * Rows have one fixed height and are virtualised, so fifty levels open as fast as eight.
 */
import { router } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { isCheckpoint, retryLevelFor } from '@/engine/progress';
import { TIERS, tierFor, type TierId, type TierInfo } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { Cloud } from '@/games/scenes/draw';
import { contentWidth } from '@/stage/layout';
import { useScreen, Zoom } from '@/stage/zoom';
import { useSave } from '@/store/store';
import { fonts, mix, palette, tierThemes } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { GameCard } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { Header, KeyCount } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { TierThemeContext } from '@/ui/ThemeContext';

const ROW = 92;
const NODE = 60;

type Row = { kind: 'level'; level: number } | { kind: 'zone'; tier: TierInfo };

/** Top of the climb first. Each tier's sign stands below its first level. */
const ROWS: Row[] = [...TIERS].reverse().flatMap((tier) => [
  ...Array.from({ length: tier.lastLevel - tier.firstLevel + 1 }, (_, i): Row => ({ kind: 'level', level: tier.lastLevel - i })),
  { kind: 'zone', tier } as Row,
]);

/** Sky over the climb: dark space at the top, teal hills at the bottom, joined smoothly. */
const SKY: Record<TierId, [string, string]> = {
  beyond: ['#141250', '#3B1F8E'],
  legendary: ['#5A2BA0', '#8A3FA6'],
  beast: ['#8E1F3C', '#C2362F'],
  rising: ['#D8603F', '#8E3F6E'],
  warmup: ['#1E8FA0', '#0F6B69'],
};
const skyAt = (i: number) => {
  const row = ROWS[Math.max(0, Math.min(ROWS.length - 1, i))] as Row;
  const tier = row.kind === 'zone' ? row.tier : tierFor(row.level);
  const n = tier.lastLevel - tier.firstLevel + 1;
  const k = row.kind === 'zone' ? 1 : (tier.lastLevel - row.level) / n;
  return mix(SKY[tier.id][0], SKY[tier.id][1], k);
};

/** The path sways: x offset of a row from the centre, −1..1. */
const sway = (i: number) => Math.sin(i * 0.85) * 0.8 + Math.sin(i * 0.31) * 0.2;

/** One small landmark per few rows, on the side the path is not. */
const Decor = memo(function Decor({ tier, i }: { tier: TierId; i: number }) {
  if (i % 3 !== 0) return null;
  const right = sway(i) < 0;
  const art = {
    warmup: <Path d="M20 78L46 18L72 78ZM58 80L78 34L98 80Z" fill="#0C5B60" />,
    rising: <Path d="M14 84V30H44V84ZM50 84V12H76V84ZM82 84V44H104V84Z" fill="#7A2E5A" opacity={0.75} />,
    beast: <Path d="M56 6L22 50H48L36 86L88 36H58L74 6Z" fill="#FFB24D" opacity={0.75} />,
    legendary: <Path d="M8 84L46 22L62 48L76 30L108 84Z" fill="#4A2190" />,
    beyond: (
      <>
        <Circle cx={58} cy={46} r={24} fill="#FF7CC8" />
        <Path d="M22 58C14 48 90 18 98 30" stroke="#7CF7FF" strokeWidth={5} fill="none" strokeLinecap="round" />
      </>
    ),
  }[tier];
  return (
    <View pointerEvents="none" style={[styles.decor, right ? { right: 10 } : { left: 10 }]}>
      <Svg width={92} height={76} viewBox="0 0 116 92">
        {i % 6 === 0 && tier !== 'beyond' && tier !== 'beast' ? <Cloud x={20} y={64} s={0.3} fill={mix(skyAt(i), '#FFFFFF', 0.22)} /> : art}
      </Svg>
    </View>
  );
});

const LevelRow = memo(function LevelRow({ i, level, state, selected, span, onPick }: { i: number; level: number; state: 'cleared' | 'here' | 'locked'; selected: boolean; span: number; onPick: (l: number) => void }) {
  const tier = tierFor(level);
  const theme = tierThemes[tier.id];
  const x = sway(i) * span;
  const cp = isCheckpoint(level);
  const open = state !== 'locked';
  const size = cp || state === 'here' ? NODE + 8 : NODE;
  const face = state === 'here' ? '#FFFFFF' : open ? theme.primary : mix(skyAt(i), palette.ink, 0.42);
  // Dots lead up to the next level; none above the top or under a tier sign.
  const nextX = i > 0 ? sway(i - 1) * span : x;
  return (
    <View style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
      {i > 0
        ? [0.36, 0.5, 0.64].map((k) => (
            <View key={k} pointerEvents="none" style={[styles.dot, { top: ROW / 2 - ROW * k - 4, transform: [{ translateX: x + (nextX - x) * k }], backgroundColor: state === 'cleared' ? '#FFFFFF' : 'rgba(255,255,255,0.32)' }]} />
          ))
        : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`Level ${level}, ${gameForLevel(level).title}${cp ? ', checkpoint' : ''}, ${state === 'cleared' ? 'cleared' : state === 'here' ? 'you are here' : 'locked'}`}
        onPress={() => onPick(level)}
        hitSlop={6}
        style={{ transform: [{ translateX: x }], width: size, height: size + 6 }}
      >
        {selected ? <View style={[styles.ring, { borderRadius: cp ? 24 : 99 }]} /> : null}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 6, bottom: 0, borderRadius: cp ? 20 : 99, backgroundColor: mix(face, palette.ink, 0.5) }} />
        <View style={{ height: size, borderRadius: cp ? 20 : 99, backgroundColor: face, alignItems: 'center', justifyContent: 'center' }}>
          <AppText style={{ fontFamily: fonts.monoBold, fontSize: 21, lineHeight: 25 }} color={state === 'here' ? palette.ink : open ? theme.onPrimary : 'rgba(255,255,255,0.72)'}>{level}</AppText>
        </View>
        {cp ? (
          <View style={styles.badge}>
            <Icon name="flag" size={14} color={open ? palette.gold : palette.textMute} />
          </View>
        ) : null}
        {state === 'cleared' && !cp ? (
          <View style={styles.badge}>
            <Icon name="check" size={13} color="#6BF0A8" strokeWidth={4} />
          </View>
        ) : null}
      </Pressable>
      {state === 'here' ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -14, left: '50%', transform: [{ translateX: x + (x > 0 ? -NODE - 62 : NODE / 2 + 2) }] }}>
          <Character id="milli" expression="determined" size={88} />
        </View>
      ) : null}
    </View>
  );
});

export default function LevelMap() {
  return (
    <View style={{ flex: 1, backgroundColor: SKY.beyond[0] }}>
      <Zoom>
        <Trail />
      </Zoom>
    </View>
  );
}

function Trail() {
  const p = useSave((s) => s.progress);
  const { width, height, insets } = useScreen();
  const cw = contentWidth(width);
  const [picked, setPicked] = useState(p.highestReached);
  const span = Math.min(width, 460) / 2 - 78;
  const theme = tierThemes[tierFor(picked).id];
  const def = gameForLevel(picked);
  const here = ROWS.findIndex((r) => r.kind === 'level' && r.level === p.highestReached);
  const panelH = 214 + Math.max(insets.bottom, 10);
  const start = retryLevelFor(Math.min(picked, p.highestReached));
  const locked = picked > p.highestReached;

  const initial = useMemo(() => {
    const visible = Math.floor((height - panelH) / ROW);
    return Math.max(0, here - Math.ceil(visible * 0.55));
    // only for the first frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = useCallback((l: number) => {
    Audio.play('ui_tap');
    setPicked(l);
  }, []);

  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1, backgroundColor: SKY.beyond[0] }}>
        <FlatList
          data={ROWS}
          keyExtractor={(r) => (r.kind === 'level' ? `l${r.level}` : r.tier.id)}
          getItemLayout={(_, i) => ({ length: ROW, offset: insets.top + 64 + ROW * i, index: i })}
          initialScrollIndex={initial}
          initialNumToRender={12}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: insets.top + 64, paddingBottom: panelH + 30, backgroundColor: SKY.warmup[1] }}
          renderItem={({ item, index: i }) => (
            <View style={{ height: ROW }}>
              <LinearGradient colors={[skyAt(i), skyAt(i + 1)]} style={[StyleSheet.absoluteFill, { bottom: -1 }]} />
              {item.kind === 'zone' ? (
                <Sign tier={item.tier} />
              ) : (
                <>
                  <Decor tier={tierFor(item.level).id} i={i} />
                  <LevelRow
                    i={i}
                    level={item.level}
                    span={span}
                    selected={item.level === picked}
                    state={item.level === p.highestReached && p.highestCleared < 50 ? 'here' : item.level <= p.highestReached ? 'cleared' : 'locked'}
                    onPick={pick}
                  />
                </>
              )}
            </View>
          )}
        />

        {/* the path fades out under the header instead of running through it */}
        <LinearGradient pointerEvents="none" colors={['rgba(18,16,58,0.96)', 'rgba(18,16,58,0.9)', 'rgba(18,16,58,0)']} locations={[0, 0.64, 1]} style={[styles.top, { height: insets.top + 104 }]} />
        <View style={[styles.top, { paddingTop: insets.top }]}>
          <View style={{ width: cw, alignSelf: 'center' }}>
            <Header title="Levels" right={<KeyCount keys={p.keys} />} />
          </View>
        </View>

        <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={{ width: cw }}>
            <GameCard
              def={def}
              width={cw}
              bannerHeight={76}
              kicker={`Level ${picked}, ${tierFor(picked).name}`}
              right={locked ? <Icon name="lock" size={24} /> : null}
            >
              {locked ? (
                <AppText variant="small" color={palette.textDim}>Clear level {picked - 1} to open it.</AppText>
              ) : (
                <Button label={`Play from level ${start}`} icon="play" variant="gold" onPress={() => router.push({ pathname: '/play', params: { start: String(start) } })} />
              )}
            </GameCard>
          </View>
        </View>
      </View>
    </TierThemeContext.Provider>
  );
}

function Sign({ tier }: { tier: TierInfo }) {
  const th = tierThemes[tier.id];
  return (
    <View style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.sign, { backgroundColor: th.primary, borderColor: mix(th.primary, palette.ink, 0.5) }]}>
        <AppText variant="heading" color={th.onPrimary} style={{ fontFamily: fonts.display }}>{tier.name}</AppText>
        <AppText variant="caption" color={th.onPrimary}>
          Levels {tier.firstLevel} to {tier.lastLevel}{tier.breather ? '' : ', no breaks'}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  decor: { position: 'absolute', top: 8 },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  ring: { position: 'absolute', left: -7, right: -7, top: -7, bottom: -7, borderWidth: 4, borderColor: '#FFFFFF' },
  badge: { position: 'absolute', right: -7, top: -7, width: 26, height: 26, borderRadius: 13, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' },
  sign: { paddingHorizontal: 22, paddingTop: 7, paddingBottom: 6, borderRadius: 18, borderBottomWidth: 6, alignItems: 'center' },
});

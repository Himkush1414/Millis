/**
 * Level 2 — Drill Down. Nine hatches. Knock every drill back before it sinks; never touch a mine.
 * Tapping an empty hatch is harmless (welcoming), a mallet swings wherever you tap.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { EXPIRY_GRACE_MS, STAGE_W, TOO_SOON_MS, type GameProps, type Point } from '../kit/types';

const ACCENT = '#7CF29A';
const COLS = 3;
const HOLE_W = 210;
const CELL_X = STAGE_W / COLS;
const TOP = 330;
const CELL_Y = 300;

interface Critter {
  id: number;
  hole: number;
  kind: 'mole' | 'bomb';
  t0: number;
  up: number;
  /** Game time of the whack, or null while the critter is still up. Declared up front. */
  hitAt: number | null;
}

/** On a tall screen (`extra`) the rows move apart, so the deck fills it. */
const holeCenter = (i: number, extra: number): Point => ({ x: CELL_X * (i % COLS) + CELL_X / 2, y: TOP + extra * 0.25 + (CELL_Y + extra * 0.35) * Math.floor(i / COLS) });

/** A drill coming up through its hatch: a steel cone, a brass thread, one lamp. */
function MoleArt() {
  return (
    <Svg width={170} height={170} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="drillSteel" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#B87B2C" />
          <Stop offset="0.32" stopColor="#FFE3A0" />
          <Stop offset="0.6" stopColor="#F0B348" />
          <Stop offset="1" stopColor="#8A5518" />
        </LinearGradient>
      </Defs>
      <Path d="M50 6 L84 74 H16 Z" fill="url(#drillSteel)" strokeLinejoin="round" stroke="#6E4212" strokeWidth={2} />
      <Path d="M41 26 L60 32 M33 42 L69 52 M24 58 L77 71" stroke="#7A4A14" strokeWidth={5} strokeLinecap="round" />
      <Path d="M42 23 L60 28.5 M34 39 L68 48.5 M25 55 L76 67.5" stroke="#FFF3CC" strokeOpacity={0.55} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M12 74 H88 V100 H12 Z" fill="#33485A" />
      <Path d="M12 74 H88 V79 H12 Z" fill="#9FC0CF" />
    </Svg>
  );
}

/** A mine: the spikes and the cross say no without any colour. */
function BombArt() {
  return (
    <Svg width={170} height={170} viewBox="0 0 100 100">
      <Path d={Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const at = (r: number, q: number) => `${50 + Math.cos(a + q) * r} ${56 + Math.sin(a + q) * r}`;
        return `M${at(28, -0.2)}L${at(46, 0)}L${at(28, 0.2)}Z`;
      }).join('')} fill="#C22B47" stroke="#4A0E20" strokeWidth={1.5} strokeLinejoin="round" />
      <Defs>
        <RadialGradient id="mineBody" cx="0.36" cy="0.3" r="0.8" fx="0.36" fy="0.3">
          <Stop offset="0" stopColor="#8B4458" />
          <Stop offset="0.5" stopColor="#401425" />
          <Stop offset="1" stopColor="#1E0812" />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={56} r={31} fill="url(#mineBody)" stroke="#FF6A82" strokeWidth={2.5} />
      <Path d="M40 46 L60 66 M60 46 L40 66" stroke="#FF6A82" strokeWidth={6.5} strokeLinecap="round" />
    </Svg>
  );
}

// Only primitives reach the worklet: captured objects are frozen on native (see src/anim/worklets.ts).
function Pop({ extra, hole, kind, t0, up, hitAt }: { extra: number; hole: number; kind: Critter['kind']; t0: number; up: number; hitAt: number }) {
  const clock = useClock();
  const style = useAnimatedStyle(() => {
    const age = clock.value - t0;
    const rise = Math.min(1, age / 110);
    const end = hitAt >= 0 ? hitAt : t0 + up;
    const sink = clock.value > end ? Math.min(1, (clock.value - end) / 140) : 0;
    const h = rise * (1 - sink);
    return { transform: [{ translateY: 160 * (1 - h) }] };
  });
  const p = holeCenter(hole, extra);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: p.x - 90, top: p.y - 175, width: 180, height: 190, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 5, top: 15 }, style]}>{kind === 'mole' ? <MoleArt /> : <BombArt />}</Animated.View>
    </View>
  );
}

/** A steel mallet, brought down where you tapped. */
function Hammer({ at, t0 }: { at: Point; t0: number }) {
  const clock = useClock();
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, (clock.value - t0) / 120);
    const gone = Math.min(1, Math.max(0, (clock.value - t0 - 170) / 160));
    return { opacity: 1 - gone, transform: [{ rotate: `${-40 + 58 * k * k}deg` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: at.x - 10, top: at.y - 150, width: 150, height: 150, transformOrigin: '10px 150px' }, style]}>
      <Svg width={150} height={150} viewBox="0 0 100 100">
        <Path d="M8 96 L56 24" stroke="#D9E6EE" strokeWidth={6} strokeLinecap="round" />
        <Path d="M42 6 L84 31 L72 51 L30 26 Z" fill="#5E7486" stroke="#C6D9E4" strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

function MoleMash({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ critters: [] as Critter[], nextAt: api.firstEventAt, id: 0, swing: null as null | { at: Point; t0: number }, lastHole: -1 }));
  const maxUp = 1 + (api.d.complexity > 0.5 ? 1 : 0);
  const bombRate = 0.12 + 0.3 * api.d.complexity;

  useTicker((t) => {
    let changed = false;
    // retire finished critters
    sim.critters = sim.critters.filter((c) => {
      const done = c.hitAt !== null ? t > c.hitAt + 300 : t > c.t0 + c.up + EXPIRY_GRACE_MS;
      if (!done) return true;
      if (c.hitAt === null && c.kind === 'mole') api.fail('A drill got away', holeCenter(c.hole, api.extra));
      changed = true;
      return false;
    });
    if (!api.isActive()) return;
    const live = sim.critters.filter((c) => c.hitAt === null);
    if (t >= sim.nextAt && live.length < maxUp) {
      const used = new Set(sim.critters.map((c) => c.hole));
      const free = Array.from({ length: 9 }, (_, i) => i).filter((i) => !used.has(i) && i !== sim.lastHole);
      const hole = api.rng.pick(free);
      const kind = sim.id > 1 && api.rng.chance(bombRate) ? 'bomb' : 'mole';
      sim.critters.push({ id: ++sim.id, hole, kind, t0: t, up: api.window(), hitAt: null });
      sim.lastHole = hole;
      sim.nextAt = t + api.gap(kind === 'bomb' ? 500 : 750);
      api.sfx(kind === 'bomb' ? 'cue' : 'cue', kind === 'bomb' ? 0.5 : 0.8, kind === 'bomb' ? 0.7 : 1);
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      sim.swing = { at: p, t0: p.t };
      const target = sim.critters.find((c) => {
        if (c.hitAt !== null) return false;
        const h = holeCenter(c.hole, api.extra);
        return Math.abs(p.x - h.x) < 130 && p.y > h.y - 230 && p.y < h.y + 60;
      });
      if (target) {
        if (target.kind === 'bomb') {
          if (p.t - target.t0 < TOO_SOON_MS) return; // meant for the last drill, not for this
          api.play('g_mole-mash_bomb');
          api.fail('That was a mine', holeCenter(target.hole, api.extra));
        } else if (p.t > target.t0 + target.up) {
          api.fail('It sank just before you hit it', holeCenter(target.hole, api.extra), Math.round(p.t - target.t0 - target.up));
        } else {
          target.hitAt = p.t;
          api.success(p.t - target.t0, { x: holeCenter(target.hole, api.extra).x, y: holeCenter(target.hole, api.extra).y - 90 });
        }
      }
      rerender();
    },
  });

  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const h = holeCenter(i, api.extra);
        return (
          <View key={i} pointerEvents="none" style={{ position: 'absolute', left: h.x - HOLE_W / 2, top: h.y - 34, width: HOLE_W, height: 68, borderRadius: 34, backgroundColor: '#0B2A2B', borderWidth: 6, borderColor: '#5C8F8C' }} />
        );
      })}
      {sim.critters.map((c) => (
        <Pop key={c.id} extra={api.extra} hole={c.hole} kind={c.kind} t0={c.t0} up={c.up} hitAt={c.hitAt ?? -1} />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const h = holeCenter(i, api.extra);
        return <View key={`lip${i}`} pointerEvents="none" style={{ position: 'absolute', left: h.x - HOLE_W / 2 - 6, top: h.y, width: HOLE_W + 12, height: 34, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, backgroundColor: '#47787A', borderTopWidth: 3, borderTopColor: '#9CCBC6' }} />;
      })}
      {sim.swing ? <Hammer key={sim.swing.t0} at={sim.swing.at} t0={sim.swing.t0} /> : null}
    </>
  );
}

export default defineGame({
  id: 'mole-mash',
  level: 2,
  title: 'Drill Down',
  verb: 'Knock down',
  rule: 'Hit every drill. Never touch a mine.',
  hint: 'Hit them before they sink back. The mines are the round ones with spikes.',
  category: 'tap',
  inputs: ['tap'],
  rtBase: 300,
  accent: ACCENT,
  tall: { spread: 0.25 },
  burst: 'chip',
  extraSounds: ['g_mole-mash_bomb'],
  Component: MoleMash,
});

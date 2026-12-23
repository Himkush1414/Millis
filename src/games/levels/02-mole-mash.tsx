/**
 * Level 2 — Mole Mash. Nine holes. Whack every mole before it ducks; never whack a bomb.
 * Empty-hole whacks are harmless (welcoming), a hammer swings wherever you tap.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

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

/** On a tall screen (`extra`) the rows move apart, so the lawn fills it. */
const holeCenter = (i: number, extra: number): Point => ({ x: CELL_X * (i % COLS) + CELL_X / 2, y: TOP + extra * 0.25 + (CELL_Y + extra * 0.35) * Math.floor(i / COLS) });

function MoleArt() {
  return (
    <Svg width={170} height={170} viewBox="0 0 100 100">
      <Path d="M14 100 C14 40 30 18 50 18 C70 18 86 40 86 100 Z" fill="#B98A5E" stroke="#6B4A2E" strokeWidth={3} />
      <Ellipse cx={50} cy={66} rx={20} ry={24} fill="#E8C9A0" />
      <Circle cx={38} cy={44} r={6} fill="#1A1020" />
      <Circle cx={62} cy={44} r={6} fill="#1A1020" />
      <Circle cx={36} cy={42} r={2} fill="#fff" />
      <Circle cx={60} cy={42} r={2} fill="#fff" />
      <Ellipse cx={50} cy={56} rx={9} ry={6} fill="#FF8FA8" />
      <Path d="M44 66 Q50 72 56 66" stroke="#1A1020" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M46 70 h3 v6 h-3z M51 70 h3 v6 h-3z" fill="#fff" />
    </Svg>
  );
}

function BombArt() {
  return (
    <Svg width={170} height={170} viewBox="0 0 100 100">
      <Path d="M58 30 C62 18 72 14 80 12" stroke="#C8A27A" strokeWidth={4} fill="none" />
      <Circle cx={82} cy={11} r={6} fill="#FFB020" />
      <Circle cx={82} cy={11} r={3} fill="#FFF3A0" />
      {/* spikes make the bomb readable without color */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <Path key={i} d={`M${50 + Math.cos(a) * 28} ${62 + Math.sin(a) * 28} L${50 + Math.cos(a + 0.15) * 38} ${62 + Math.sin(a + 0.15) * 38} L${50 + Math.cos(a + 0.3) * 28} ${62 + Math.sin(a + 0.3) * 28} Z`} fill="#3A0A14" />;
      })}
      <Circle cx={50} cy={62} r={30} fill="#26131D" stroke="#FF4D6D" strokeWidth={3} />
      <Path d="M38 56 L46 64 M46 56 L38 64 M54 56 L62 64 M62 56 L54 64" stroke="#FF4D6D" strokeWidth={4} strokeLinecap="round" />
      <Path d="M40 76 Q50 70 60 76" stroke="#FF4D6D" strokeWidth={3} fill="none" />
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
    return { transform: [{ translateY: 150 * (1 - h) }, { scaleY: hitAt >= 0 && clock.value > hitAt ? 0.75 : 1 }] };
  });
  const p = holeCenter(hole, extra);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: p.x - 90, top: p.y - 175, width: 180, height: 190, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 5, top: 15 }, style]}>{kind === 'mole' ? <MoleArt /> : <BombArt />}</Animated.View>
    </View>
  );
}

function Hammer({ at, t0 }: { at: Point; t0: number }) {
  const clock = useClock();
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, (clock.value - t0) / 160);
    return { opacity: clock.value - t0 > 380 ? 0 : 1, transform: [{ rotate: `${-55 + 75 * k}deg` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: at.x - 10, top: at.y - 150, width: 150, height: 150, transformOrigin: '10px 150px' }, style]}>
      <Svg width={150} height={150} viewBox="0 0 100 100">
        <Path d="M6 96 L56 22" stroke="#C99A6B" strokeWidth={9} strokeLinecap="round" />
        <Path d="M40 4 L86 30 L72 54 L26 28 Z" fill="#8C6BFF" stroke="#E6DCFF" strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

function MoleMash({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ critters: [] as Critter[], nextAt: api.firstEventAt, id: 0, swing: null as null | { at: Point; t0: number }, lastHole: -1 }));
  const maxUp = 1 + (api.d.complexity > 0.5 ? 1 : 0);
  const bombRate = 0.14 + 0.3 * api.d.complexity;

  useTicker((t) => {
    let changed = false;
    // retire finished critters
    sim.critters = sim.critters.filter((c) => {
      const done = c.hitAt !== null ? t > c.hitAt + 300 : t > c.t0 + c.up + EXPIRY_GRACE_MS;
      if (!done) return true;
      if (c.hitAt === null && c.kind === 'mole') api.fail('A mole escaped', holeCenter(c.hole, api.extra));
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
          api.play('g_mole-mash_bomb');
          api.fail('Whacked a bomb', holeCenter(target.hole, api.extra));
        } else if (p.t > target.t0 + target.up) {
          api.fail('The mole ducked just before the hammer', holeCenter(target.hole, api.extra), Math.round(p.t - target.t0 - target.up));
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
          <View key={i} pointerEvents="none" style={{ position: 'absolute', left: h.x - HOLE_W / 2, top: h.y - 34, width: HOLE_W, height: 68, borderRadius: 34, backgroundColor: '#0E2A20', borderWidth: 6, borderColor: '#8A5A34' }} />
        );
      })}
      {sim.critters.map((c) => (
        <Pop key={c.id} extra={api.extra} hole={c.hole} kind={c.kind} t0={c.t0} up={c.up} hitAt={c.hitAt ?? -1} />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const h = holeCenter(i, api.extra);
        return <View key={`lip${i}`} pointerEvents="none" style={{ position: 'absolute', left: h.x - HOLE_W / 2 - 6, top: h.y, width: HOLE_W + 12, height: 34, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, backgroundColor: '#8A5A34' }} />;
      })}
      {sim.swing ? <Hammer key={sim.swing.t0} at={sim.swing.at} t0={sim.swing.t0} /> : null}
    </>
  );
}

export default defineGame({
  id: 'mole-mash',
  level: 2,
  title: 'Mole Mash',
  verb: 'Whack',
  rule: 'Whack every mole. Never whack a bomb.',
  hint: 'Catch them before they duck. Bombs are the spiky ones with crossed eyes.',
  category: 'tap',
  inputs: ['tap'],
  rtBase: 300,
  accent: ACCENT,
  tall: { spread: 0.25 },
  burst: 'leaf',
  extraSounds: ['g_mole-mash_bomb'],
  Component: MoleMash,
});

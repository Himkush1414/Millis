/**
 * Level 25 — Sand Tower. A block of wet sand swings above the tower. Tap to drop it when it
 * hangs right over the top. Each block starts from the other side, and the tower sinks as it
 * grows, so the top is always in the same place. Waiting too long dries the sand out.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { mix } from '@/theme/tokens';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { INK } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD98A';
const TONES = ['#F6D48B', '#EDBE72', '#F9E0A6'];
const W = 300;
const H = 96;
const LO = 190;
const HI = STAGE_W - 190;
const SWING_Y = 520;
const TOP_Y = 860;
/** Blocks drawn below the top one. The rest have sunk into the beach. */
const SHOWN = 5;
const DROP_MS = 150;
const PASSES = 3;

interface Swing {
  id: number;
  t0: number;
  from: 0 | 1; // starts at the left or right end
}
interface Block {
  id: number;
  x: number;
  at: number; // game time it was dropped
}

/** Where a swinging block is: end to end at a steady speed. */
function swingX(s: Pick<Swing, 't0' | 'from'>, v: number, t: number): { x: number; dir: 1 | -1 } {
  const span = HI - LO;
  const u = (Math.max(0, t - s.t0) * v) % (2 * span);
  const out = u <= span;
  const along = out ? u : 2 * span - u;
  const right = out === (s.from === 0);
  return { x: s.from === 0 ? LO + along : HI - along, dir: right ? 1 : -1 };
}

function Sand({ tone, shell }: { tone: string; shell: boolean }) {
  return (
    <Svg width={W} height={H + 14} viewBox={`0 0 ${W} ${H + 14}`}>
      <Rect y={14} width={W} height={H} rx={20} fill={mix(tone, INK, 0.45)} />
      <Rect width={W} height={H} rx={20} fill={tone} />
      <Path d={`M20 0h${W - 40}a20 20 0 0 1 20 20v6H0v-6a20 20 0 0 1 20-20z`} fill="#FFFFFF" opacity={0.35} />
      <Path d="M36 62h.1M74 78h.1M232 58h.1M262 80h.1M112 58h.1M190 80h.1" stroke={mix(tone, INK, 0.35)} strokeWidth={9} strokeLinecap="round" />
      {shell ? (
        <>
          <Path d="M150 82c-30 0-36-46 0-46s30 46 0 46z" fill="#FF9A86" />
          <Path d="M150 80V42M142 78l-12-28M158 78l12-28" stroke="#D96A5C" strokeWidth={4} strokeLinecap="round" />
        </>
      ) : (
        <Circle cx={150} cy={62} r={9} fill={mix(tone, INK, 0.25)} />
      )}
    </Svg>
  );
}

function Swinging({ s, v }: { s: Swing; v: number }) {
  const clock = useClock();
  const { t0, from } = s; // capture numbers, not the block: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const span = HI - LO;
    const u = (Math.max(0, clock.value - t0) * v) % (2 * span);
    const along = u <= span ? u : 2 * span - u;
    return { transform: [{ translateX: (from === 0 ? LO + along : HI - along) - W / 2 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: SWING_Y }, st]}>
      <View style={{ position: 'absolute', left: W / 2 - 4, top: -1100, width: 8, height: 1104, backgroundColor: '#0B4E7A' }} />
      <Sand tone={TONES[s.id % TONES.length] as string} shell={s.id % 3 === 0} />
    </Animated.View>
  );
}

/** `depth` 0 is the top block. A new block falls onto the tower and pushes it all down by one. */
function Placed({ b, depth, pushedAt }: { b: Block; depth: number; pushedAt: number }) {
  const clock = useClock();
  const from = depth === 0 ? SWING_Y : TOP_Y + (depth - 1) * H;
  const to = TOP_Y + depth * H;
  const start = depth === 0 ? b.at : pushedAt + DROP_MS;
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - start) / DROP_MS));
    return { transform: [{ translateY: from + (to - from) * k * k }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: b.x - W / 2, top: 0 }, st]}>
      <Sand tone={TONES[b.id % TONES.length] as string} shell={b.id % 3 === 0} />
    </Animated.View>
  );
}

function SandTower({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(55 + 42 * api.d.factor);
  const v = 0.34 * Math.sqrt(api.d.speed);
  const patience = (PASSES * (HI - LO)) / v;
  const sim = useSim(() => ({
    v,
    swing: null as Swing | null,
    nextAt: api.firstEventAt,
    id: SHOWN,
    top: STAGE_W / 2,
    pushedAt: -1e6,
    blocks: Array.from({ length: SHOWN }, (_, i) => ({ id: SHOWN - 1 - i, x: STAGE_W / 2, at: -1e6 })) as Block[],
  }));

  useTicker((t) => {
    const s = sim.swing;
    if (!s && t >= sim.nextAt && api.isActive()) {
      sim.id++;
      sim.swing = { id: sim.id, t0: t, from: sim.id % 2 === 0 ? 0 : 1 };
      api.sfx('cue', 0.5);
      rerender();
    } else if (s && t > s.t0 + patience + EXPIRY_GRACE_MS) {
      api.fail('The sand dried out', { x: swingX(s, v, t).x, y: SWING_Y });
    }
  });

  usePointer({
    down: (p) => {
      const s = sim.swing;
      if (!s || p.t < s.t0) return;
      const { x, dir } = swingX(s, v, p.t);
      const err = Math.round(((x - sim.top) * dir) / v);
      const at = { x, y: TOP_Y };
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? 'Dropped it too soon' : 'Dropped it too late', at, err > 0 ? err - tol : undefined);
        return;
      }
      // Half the slip stays visible, so the tower leans the way you tapped but never walks away.
      const placed = Math.max(LO + 90, Math.min(HI - 90, sim.top + (x - sim.top) / 2));
      sim.blocks = [{ id: s.id, x: placed, at: p.t }, ...sim.blocks].slice(0, SHOWN + 1);
      sim.top = placed;
      sim.pushedAt = p.t;
      sim.swing = null;
      sim.nextAt = p.t + 260 + api.gap(300);
      api.onTime(err, tol, at);
      rerender();
    },
  });

  return (
    <>
      {/* the landing strip: how far off still counts */}
      <View pointerEvents="none" style={{ position: 'absolute', left: sim.top - W / 2, top: SWING_Y + H + 14, width: W, height: TOP_Y - SWING_Y - H - 14, backgroundColor: 'rgba(255,255,255,0.14)' }} />
      {sim.blocks.map((b, i) => (
        <Placed key={`${b.id}-${i}`} b={b} depth={i} pushedAt={sim.pushedAt} />
      ))}
      {sim.swing ? <Swinging key={sim.swing.id} s={sim.swing} v={v} /> : null}
    </>
  );
}

export default defineGame({
  id: 'sand-tower',
  level: 25,
  title: 'Sand Tower',
  verb: 'Drop it',
  rule: 'Drop each block right on top of the tower.',
  hint: 'Tap anywhere to let go. Drop it while it hangs inside the bright strip.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 260,
  targetScale: 0.8,
  accent: ACCENT,
  tall: { area: [860, 480, 1360] },
  burst: 'drop',
  Component: SandTower,
});

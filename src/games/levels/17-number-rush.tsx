/**
 * Level 17 — Number Rush. A cluster of numbered bubbles appears and starts collapsing.
 * Tap them in ascending order (lowest first) before the cluster implodes.
 * Numbers are not consecutive, so you have to actually read them.
 */
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts } from '@/theme/tokens';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist, spawnPoint } from '../kit/geometry';
import { DrainBar } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFE066';
const R = 78;

interface Bubble extends Point {
  n: number;
  done: boolean;
}
interface Cluster {
  id: number;
  t0: number;
  win: number;
  bubbles: Bubble[];
}

function BubbleView({ b, t0, win, cx, cy }: { b: Bubble; t0: number; win: number; cx: number; cy: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    // drift 22% toward the cluster center as time runs out: the "collapse"
    const k = Math.min(1, Math.max(0, (clock.value - t0) / win));
    const pop = Math.min(1, Math.max(0, (clock.value - t0) / 160));
    return { opacity: pop, transform: [{ translateX: (cx - b.x) * 0.22 * k * k }, { translateY: (cy - b.y) * 0.22 * k * k }, { scale: 0.6 + 0.4 * pop }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: b.x - R, top: b.y - R, width: R * 2, height: R * 2, borderRadius: R, borderWidth: b.done ? 5 : 0, borderBottomWidth: b.done ? 5 : 14, borderColor: b.done ? 'rgba(255,255,255,0.35)' : '#D9A24A', backgroundColor: b.done ? 'transparent' : '#FFF1D6', alignItems: 'center', justifyContent: 'center' }, st]}>
      {!b.done ? <Text style={{ fontFamily: fonts.monoBold, fontSize: 68, color: '#7A2E12' }}>{b.n}</Text> : null}
    </Animated.View>
  );
}

function NumberRush({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ c: null as Cluster | null, nextAt: api.firstEventAt, id: 0 }));
  const size = Math.min(6, 3 + Math.round(api.d.complexity * 4));

  useTicker((t) => {
    const c = sim.c;
    if (!c && t >= sim.nextAt && api.isActive()) {
      const nums = api.rng.shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, size);
      const pts: Point[] = [];
      for (let i = 0; i < size; i++) pts.push(spawnPoint(api.rng, pts, R * 2.6, R + 20));
      sim.c = { id: ++sim.id, t0: t, win: api.window(260 + size * 210), bubbles: pts.map((p, i) => ({ ...p, n: nums[i] as number, done: false })) };
      api.sfx('cue', 0.7);
      rerender();
    } else if (c && t > c.t0 + c.win + EXPIRY_GRACE_MS) {
      api.fail('The cluster collapsed', c.bubbles.find((b) => !b.done));
    }
  });

  usePointer({
    down: (p) => {
      const c = sim.c;
      if (!c) return;
      // judge against where each bubble is drawn right now (they drift inward)
      const k = Math.min(1, Math.max(0, (p.t - c.t0) / c.win));
      const ccx = c.bubbles.reduce((a, b) => a + b.x, 0) / c.bubbles.length;
      const ccy = c.bubbles.reduce((a, b) => a + b.y, 0) / c.bubbles.length;
      const drawn = (b: Bubble): Point => ({ x: b.x + (ccx - b.x) * 0.22 * k * k, y: b.y + (ccy - b.y) * 0.22 * k * k });
      const hit = c.bubbles.find((b) => !b.done && dist(p, drawn(b)) <= R * 1.25);
      if (!hit) return; // empty space is harmless here
      const lowest = Math.min(...c.bubbles.filter((b) => !b.done).map((b) => b.n));
      if (hit.n !== lowest) {
        api.fail(`Out of order — ${lowest} came before ${hit.n}`, hit);
        return;
      }
      if (p.t > c.t0 + c.win) {
        api.fail('The cluster had just collapsed', hit, Math.round(p.t - c.t0 - c.win));
        return;
      }
      hit.done = true;
      if (c.bubbles.every((b) => b.done)) {
        sim.c = null;
        sim.nextAt = p.t + api.gap(700);
        // a whole cluster is a sequence, not a single reaction: show its time, don't log it as RT
        api.callout(`${((p.t - c.t0) / 1000).toFixed(2)} s`, 'good');
        api.success(undefined, hit);
      } else {
        api.sfx('ok', 0.45, 1 + 0.08 * c.bubbles.filter((b) => b.done).length);
      }
      rerender();
    },
  });

  const c = sim.c;
  const cx = c ? c.bubbles.reduce((a, b) => a + b.x, 0) / c.bubbles.length : 0;
  const cy = c ? c.bubbles.reduce((a, b) => a + b.y, 0) / c.bubbles.length : 0;
  return (
    <>
      {c ? (
        <View key={c.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          {c.bubbles.map((b) => (
            <BubbleView key={b.n} b={{ ...b }} t0={c.t0} win={c.win} cx={cx} cy={cy} />
          ))}
          <DrainBar x={STAGE_W / 2} y={120} width={600} t0={c.t0} dur={c.win} color="#FFE066" />
        </View>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'number-rush',
  level: 17,
  title: 'Number Rush',
  rule: 'Tap the numbers in ascending order before they collapse.',
  hint: 'Lowest number first, then the next, and so on. Numbers skip around — read carefully. Clear the cluster before the bar runs out.',
  category: 'choice',
  inputs: ['tap'],
  rtBase: 300,
  targetScale: 0.55,
  accent: ACCENT,
  burst: 'bubble',
  Component: NumberRush,
});

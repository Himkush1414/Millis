/**
 * Level 33 — Quick Count. A cluster of dots flashes for a split second. Then tap how many
 * there were. Small counts can be "seen" instantly; bigger ones need a sharp estimate.
 */
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts } from '@/theme/tokens';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { Backdrop, DrainBar, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFB86B';
const DOT = 46;
const FIELD = { top: 260, bottom: 860 };
const BTN_Y = 1080;
const BTN = 160;

interface Round {
  id: number;
  dots: Point[];
  options: number[];
  showAt: number;
  hideAt: number;
  win: number;
}

const btnX = (i: number, n: number) => STAGE_W / 2 + (i - (n - 1) / 2) * (BTN + 24);

/** Each dot is visible only between showAt and hideAt, on the game clock. */
function FlashDot({ d, showAt, hideAt }: { d: Point; showAt: number; hideAt: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => ({ opacity: clock.value >= showAt && clock.value < hideAt ? 1 : 0 }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: d.x - DOT / 2, top: d.y - DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: ACCENT }, st]} />;
}

function QuickCount({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Round | null, nextAt: api.firstEventAt, id: 0, answering: false }));
  const flashMs = 180 + 220 * api.d.pace;
  const maxCount = 5 + Math.round(api.d.complexity * 4);

  useTicker((t) => {
    const r = sim.r;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const count = api.rng.int(3, maxCount);
      const dots: Point[] = [];
      for (let i = 0; i < count; i++) {
        let best: Point = { x: STAGE_W / 2, y: 560 };
        for (let k = 0; k < 40; k++) {
          const p = { x: api.rng.range(PLAY.left + DOT, PLAY.right - DOT), y: api.rng.range(FIELD.top + DOT, FIELD.bottom - DOT) };
          best = p;
          if (dots.every((d) => dist(d, p) > DOT * 2.4)) break;
        }
        dots.push(best);
      }
      const opts = new Set<number>([count]);
      while (opts.size < 4) {
        const o = count + api.rng.pick([-2, -1, 1, 2]);
        if (o >= 1) opts.add(o);
      }
      const showAt = t + 350;
      sim.r = { id: ++sim.id, dots, options: [...opts].sort((a, b) => a - b), showAt, hideAt: showAt + flashMs, win: api.window() };
      sim.answering = false;
      rerender();
      return;
    }
    if (!r) return;
    if (!sim.answering && t >= r.hideAt) {
      sim.answering = true;
      rerender();
    }
    if (t > r.hideAt + r.win + EXPIRY_GRACE_MS) api.fail(`Too slow — there were ${r.dots.length}`, { x: STAGE_W / 2, y: 560 });
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r || p.t < r.hideAt) return;
      const i = r.options.findIndex((_, k) => Math.abs(p.x - btnX(k, r.options.length)) < BTN / 2 + 10 && Math.abs(p.y - BTN_Y) < BTN / 2 + 20);
      if (i < 0) return;
      const at = { x: btnX(i, r.options.length), y: BTN_Y };
      if (r.options[i] !== r.dots.length) {
        api.fail(`It was ${r.dots.length}, not ${r.options[i]}`, at);
        return;
      }
      if (p.t > r.hideAt + r.win) {
        api.fail('Right count, a little late', at, Math.round(p.t - r.hideAt - r.win));
        return;
      }
      sim.r = null;
      sim.nextAt = p.t + api.gap(700);
      api.success(p.t - r.hideAt, at);
      rerender();
    },
  });

  const r = sim.r;
  return (
    <>
      <Backdrop motif="dots" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: PLAY.left, top: FIELD.top, width: PLAY.right - PLAY.left, height: FIELD.bottom - FIELD.top, borderRadius: 30, borderWidth: 2, borderColor: 'rgba(124,247,255,0.2)' }} />
      {r ? r.dots.map((d, i) => <FlashDot key={`${r.id}-${i}`} d={d} showAt={r.showAt} hideAt={r.hideAt} />) : null}
      {r && sim.answering ? (
        <>
          {r.options.map((o, i) => (
            <View key={`${r.id}-${o}`} pointerEvents="none" style={{ position: 'absolute', left: btnX(i, r.options.length) - BTN / 2, top: BTN_Y - BTN / 2, width: BTN, height: BTN, borderRadius: 30, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.monoBold, fontSize: 72, color: '#F2FBFF' }}>{o}</Text>
            </View>
          ))}
          <DrainBar key={`d${r.id}`} x={STAGE_W / 2} y={BTN_Y + 140} width={600} t0={r.hideAt} dur={r.win} color={ACCENT} />
        </>
      ) : null}
      <StageText x={STAGE_W / 2} y={190} size={34} color="rgba(255,255,255,0.5)">how many?</StageText>
    </>
  );
}

export default defineGame({
  id: 'quick-count',
  level: 33,
  title: 'Quick Count',
  rule: 'Count the flash. Tap the number.',
  hint: 'Dots flash for a blink. Then four numbers appear — tap how many dots there were, before the bar runs out.',
  category: 'estimate',
  inputs: ['tap'],
  rtBase: 560,
  accent: ACCENT,
  Component: QuickCount,
});

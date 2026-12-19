/**
 * Level 38 — Bounce Keeper. A ball rises and falls. Tap while it is inside the glowing
 * strike band to knock it back up. Tap outside the band, or let it drop through, and it's over.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Mover, Orb, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#C6FF5E';
const BAND_TOP = 1000;
const BAND_BOT = 1130;
const BAND_MID = (BAND_TOP + BAND_BOT) / 2;
const R = 52;

interface Launch {
  t0: number;
  x0: number;
  y0: number;
  vx: number;
  vy: number; // px/ms, negative = up
}

function BounceKeeper({ api }: GameProps) {
  const rerender = useRerender();
  const bandMs = api.window(150);
  const vBand = (BAND_BOT - BAND_TOP) / bandMs;
  const g = (vBand * vBand) / (2 * 520);
  const sim = useSim(() => ({ l: { t0: api.firstEventAt, x0: STAGE_W / 2, y0: BAND_TOP - 520, vx: 0, vy: 0 } as Launch, wasIn: false }));

  const at = (l: Launch, t: number) => {
    const dt = Math.max(0, t - l.t0);
    let x = l.x0 + l.vx * dt;
    // reflect off the side walls
    const lo = 90 + R;
    const hi = STAGE_W - 90 - R;
    const span = hi - lo;
    let u = (x - lo) % (2 * span);
    if (u < 0) u += 2 * span;
    x = lo + (u > span ? 2 * span - u : u);
    return { x, y: l.y0 + l.vy * dt + 0.5 * g * dt * dt };
  };

  useTicker((t) => {
    if (!api.isActive()) return;
    const { y } = at(sim.l, t);
    const inBand = y >= BAND_TOP && y <= BAND_BOT;
    if (inBand !== sim.wasIn) {
      sim.wasIn = inBand;
      if (inBand) api.sfx('cue', 0.4, 1.3);
    }
    if (y > BAND_BOT && (y - BAND_BOT) / vBand > EXPIRY_GRACE_MS) api.fail('The ball dropped through', { x: at(sim.l, t).x, y: BAND_BOT });
  });

  usePointer({
    down: (p) => {
      const pos = at(sim.l, p.t);
      const falling = sim.l.vy + g * (p.t - sim.l.t0) > 0;
      if (pos.y < BAND_TOP) {
        if (!falling || pos.y < BAND_TOP - 260) return; // tapping while it's high up is harmless
        api.fail('Too early — wait for the band', { x: pos.x, y: pos.y });
        return;
      }
      if (pos.y > BAND_BOT) {
        api.fail('Just below the band', { x: pos.x, y: BAND_BOT }, Math.round((pos.y - BAND_BOT) / vBand));
        return;
      }
      // knock it back up to a random apex
      const apex = api.rng.range(380, 580);
      const vy = -Math.sqrt(2 * g * (pos.y - apex));
      const vx = api.rng.range(-0.25, 0.25) * (0.5 + api.d.complexity);
      sim.l = { t0: p.t, x0: pos.x, y0: pos.y, vx, vy };
      api.success(undefined, { x: pos.x, y: pos.y });
      rerender();
    },
  });

  const l = sim.l;
  const lo = 90 + R;
  const span = STAGE_W - 90 - R - lo;
  const pos = (t: number): [number, number] => {
    'worklet';
    const dt = Math.max(0, t - l.t0);
    let u = (l.x0 + l.vx * dt - lo) % (2 * span);
    if (u < 0) u += 2 * span;
    return [lo + (u > span ? 2 * span - u : u), l.y0 + l.vy * dt + 0.5 * g * dt * dt];
  };

  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 40, top: BAND_TOP, width: STAGE_W - 80, height: BAND_BOT - BAND_TOP, borderRadius: 24, backgroundColor: 'rgba(124,247,255,0.12)', borderWidth: 4, borderColor: ACCENT, borderStyle: 'dashed' }} />
      <StageText x={STAGE_W / 2} y={BAND_MID + 120} size={30} color="rgba(255,255,255,0.5)">tap while the ball is in the band</StageText>
      <Mover pos={pos} size={R * 2.4}>
        <Orb size={R * 2} color="#FF7CF2" />
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'bounce-keeper',
  level: 38,
  title: 'Bounce Keeper',
  rule: 'Tap the ball as it drops into the strike band.',
  hint: 'Tap anywhere while the ball is inside the dashed band to knock it back up. Too early or too late ends the run.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  Component: BounceKeeper,
});

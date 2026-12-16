/**
 * Level 16 — Peripheral Ping. Keep your eyes on the center. Pings flash near the edges.
 * Tap a ping only while the center shows a RING (◯). While it shows a CROSS (✕), let pings go.
 * The center never changes during a ping, so every decision is fair.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist } from '../kit/geometry';
import { ApproachRing, Backdrop, Glyph, Sprite } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FF4D6D';
const GO = '#7CF29A';
const CX = STAGE_W / 2;
const CY = STAGE_H / 2;
const R = 64;

interface Ping extends Point {
  id: number;
  t0: number;
  win: number;
  valid: boolean;
}

function edgePoint(rng: { range: (a: number, b: number) => number; int: (a: number, b: number) => number }, inset: number): Point {
  const side = rng.int(0, 3);
  const m = 70 + R;
  if (side === 0) return { x: rng.range(m, STAGE_W - m), y: m + inset };
  if (side === 1) return { x: rng.range(m, STAGE_W - m), y: STAGE_H - m - inset };
  if (side === 2) return { x: m + inset, y: rng.range(m + 120, STAGE_H - m - 120) };
  return { x: STAGE_W - m - inset, y: rng.range(m + 120, STAGE_H - m - 120) };
}

function PeripheralPing({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ ping: null as Ping | null, mode: 'ring' as 'ring' | 'cross', nextAt: api.firstEventAt, switchAt: api.firstEventAt + 2400, id: 0, valids: 0 }));
  const inset = 60 * (1 - api.d.complexity); // pings creep further out as levels rise

  useTicker((t) => {
    const p = sim.ping;
    if (p) {
      const end = p.t0 + p.win;
      if (p.valid && t > end + EXPIRY_GRACE_MS) {
        api.fail('Missed a ping while the center showed ◯', p);
        return;
      }
      if (!p.valid && t > end) {
        sim.ping = null;
        sim.nextAt = t + api.gap(500);
        rerender();
      }
      return;
    }
    if (!api.isActive()) return;
    if (t >= sim.switchAt) {
      sim.mode = sim.mode === 'ring' ? 'cross' : 'ring';
      sim.switchAt = t + api.rng.range(1800, 3600);
      sim.nextAt = Math.max(sim.nextAt, t + 450); // let the new symbol register first
      api.sfx('cue', 0.3, 0.6);
      rerender();
      return;
    }
    if (t >= sim.nextAt) {
      const valid = sim.mode === 'ring';
      sim.ping = { ...edgePoint(api.rng, inset), id: ++sim.id, t0: t, win: api.window(), valid };
      api.sfx('cue', 0.6, 1.2);
      rerender();
    }
  });

  usePointer({
    down: (pt) => {
      const p = sim.ping;
      if (!p || dist(pt, p) > R * 1.6) return; // taps away from a ping are harmless
      if (!p.valid) {
        api.fail('The center showed ✕ — that ping was off-limits', p);
        return;
      }
      if (pt.t > p.t0 + p.win) {
        api.fail('Just missed the ping', p, Math.round(pt.t - p.t0 - p.win));
        return;
      }
      sim.ping = null;
      sim.nextAt = pt.t + api.gap(700);
      api.success(pt.t - p.t0, p);
      rerender();
    },
  });

  const p = sim.ping;
  return (
    <>
      <Backdrop motif="rings" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 120, top: CY - 120, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        {sim.mode === 'ring' ? <Glyph shape="ring" size={150} color={GO} /> : <Glyph shape="cross" size={140} color={ACCENT} />}
      </View>
      {p ? (
        <>
          {/* identical look for valid and invalid pings: only the center decides */}
          <ApproachRing key={`r${p.id}`} x={p.x} y={p.y} size={R * 2} t0={p.t0} window={p.win} color="rgba(255,255,255,0.7)" />
          <Sprite key={p.id} x={p.x} y={p.y} size={R * 2.4} t0={p.t0} appear={80}>
            <Glyph shape="diamond" size={R * 2} color="#FFFFFF" />
          </Sprite>
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'peripheral-ping',
  level: 16,
  title: 'Peripheral Ping',
  rule: 'Watch the center. Tap edge pings only when it shows ◯.',
  hint: 'Pings appear near the edges. Center shows ◯ → tap them. Center shows ✕ → let them fade. The center never switches mid-ping.',
  category: 'peripheral',
  inputs: ['tap'],
  rtBase: 340,
  accent: ACCENT,
  Component: PeripheralPing,
});

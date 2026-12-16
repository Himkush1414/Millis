/**
 * Level 5 — Light Chain. A board of lamps. One lights up — tap it while it glows.
 * The chain speeds up, and later two lamps can be lit at once. Dark lamps must not be tapped.
 * A lit lamp has a glowing filament and rays; a dark lamp is an outline (not color-only).
 */
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { ApproachRing, Backdrop, Sprite } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFD45E';
const COLS = 3;
const ROWS = 4;
const CELL = 240;
const LEFT = (STAGE_W - CELL * COLS) / 2 + CELL / 2;
const TOP = 330;
const LAMP_R = 82;

const lampAt = (i: number): Point => ({ x: LEFT + CELL * (i % COLS), y: TOP + CELL * Math.floor(i / COLS) });

interface Lit {
  id: number;
  lamp: number;
  t0: number;
  win: number;
}

function Bulb({ lit }: { lit: boolean }) {
  return (
    <Svg width={LAMP_R * 2.2} height={LAMP_R * 2.2} viewBox="0 0 100 100">
      {lit
        ? Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            return <Path key={k} d={`M${50 + Math.cos(a) * 40} ${46 + Math.sin(a) * 40} L${50 + Math.cos(a) * 48} ${46 + Math.sin(a) * 48}`} stroke={ACCENT} strokeWidth={4} strokeLinecap="round" />;
          })
        : null}
      <Circle cx={50} cy={44} r={30} fill={lit ? ACCENT : 'rgba(255,255,255,0.03)'} stroke={lit ? '#FFF6D0' : 'rgba(255,255,255,0.22)'} strokeWidth={4} />
      <Path d="M40 52 L45 40 L50 52 L55 40 L60 52" stroke={lit ? '#7A4A00' : 'rgba(255,255,255,0.25)'} strokeWidth={3.5} fill="none" strokeLinejoin="round" />
      <Path d="M38 74 H62 M40 82 H60 M44 90 H56" stroke="rgba(255,255,255,0.35)" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}

function LightChain({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ lit: [] as Lit[], nextAt: api.firstEventAt, id: 0, last: -1 }));
  const maxLit = api.d.complexity >= 0.12 ? 2 : 1;

  useTicker((t) => {
    for (const l of sim.lit) {
      if (t > l.t0 + l.win + EXPIRY_GRACE_MS) {
        api.fail('A lamp went dark', lampAt(l.lamp));
        return;
      }
    }
    if (api.isActive() && t >= sim.nextAt && sim.lit.length < maxLit) {
      const busy = new Set(sim.lit.map((l) => l.lamp));
      const options = Array.from({ length: COLS * ROWS }, (_, i) => i).filter((i) => !busy.has(i) && i !== sim.last);
      const lamp = api.rng.pick(options);
      sim.lit.push({ id: ++sim.id, lamp, t0: t, win: api.window() });
      sim.last = lamp;
      // the next link of the chain may arrive while this one is still glowing
      sim.nextAt = t + api.gap(maxLit > 1 ? 520 : 700);
      api.sfx('cue', 0.6, 0.9 + 0.05 * (lamp % 4));
      rerender();
    }
  });

  usePointer({
    down: (p) => {
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < COLS * ROWS; i++) {
        const c = lampAt(i);
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (bestD > CELL * 0.55) return; // between lamps / outside the board: harmless
      const hit = sim.lit.find((l) => l.lamp === best);
      if (!hit) {
        api.fail('Tapped a dark lamp', lampAt(best));
        return;
      }
      if (p.t > hit.t0 + hit.win) {
        api.fail('The lamp had just gone dark', lampAt(best), Math.round(p.t - hit.t0 - hit.win));
        return;
      }
      sim.lit = sim.lit.filter((l) => l !== hit);
      if (sim.lit.length === 0) sim.nextAt = Math.max(sim.nextAt, p.t + api.gap(380));
      api.success(p.t - hit.t0, lampAt(best));
      rerender();
    },
  });

  return (
    <>
      <Backdrop motif="circuit" color={ACCENT} />
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const c = lampAt(i);
        const on = sim.lit.some((l) => l.lamp === i);
        return on ? null : (
          <View key={i} pointerEvents="none" style={{ position: 'absolute', left: c.x - LAMP_R * 1.1, top: c.y - LAMP_R * 1.1 }}>
            <Bulb lit={false} />
          </View>
        );
      })}
      {sim.lit.map((l) => {
        const c = lampAt(l.lamp);
        return (
          <View key={l.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            <ApproachRing x={c.x} y={c.y - 10} size={LAMP_R * 1.6} t0={l.t0} window={l.win} color={ACCENT} thickness={5} />
            <Sprite x={c.x} y={c.y} size={LAMP_R * 2.2} t0={l.t0} appear={140}>
              <Bulb lit />
            </Sprite>
          </View>
        );
      })}
    </>
  );
}

export default defineGame({
  id: 'light-chain',
  level: 5,
  title: 'Light Chain',
  rule: 'Tap each lamp while it glows.',
  hint: 'Lamps light up one after another — tap every glowing one before its ring closes. Never tap a dark lamp.',
  category: 'tap',
  inputs: ['tap'],
  rtBase: 290,
  accent: ACCENT,
  Component: LightChain,
});

/**
 * Level 3 — Green Light. A signal tower shows GO (round, ▶) or STOP (octagon, ✋).
 * Tap on GO, freeze on STOP. Shapes and words carry the meaning, never color alone.
 * Taps while the tower is dark are harmless here (warm-up kindness).
 */
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { ApproachRing, Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#3DFFA0';
const STOP_C = '#FF5D73';
const CX = STAGE_W / 2;
const CY = 640;

interface Signal {
  id: number;
  kind: 'go' | 'stop';
  t0: number;
  win: number;
}

function Tower() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 210, top: CY - 330, width: 420, height: 660 }}>
      <Svg width={420} height={660} viewBox="0 0 420 660">
        <Rect x={20} y={20} width={380} height={620} rx={80} fill="#0B1020" stroke="#22304A" strokeWidth={8} />
        <Rect x={60} y={60} width={300} height={540} rx={60} fill="#070A14" />
        <Circle cx={210} cy={330} r={150} fill="none" stroke="#1A2338" strokeWidth={10} />
        <Path d="M180 640 V700 M240 640 V700" stroke="#22304A" strokeWidth={14} />
      </Svg>
    </View>
  );
}

function GreenLight({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ sig: null as Signal | null, nextAt: api.firstEventAt + 300, id: 0, stopsInRow: 0, gos: 0 }));
  const stopRate = 0.22 + 0.25 * api.d.complexity;

  useTicker((t) => {
    const s = sim.sig;
    if (!s && t >= sim.nextAt && api.isActive()) {
      // Never more than two STOPs in a row; first signal is always GO so the rule is learned by doing.
      const stop = sim.gos > 0 && sim.stopsInRow < 2 && api.rng.chance(stopRate);
      sim.sig = { id: ++sim.id, kind: stop ? 'stop' : 'go', t0: t, win: api.window() };
      sim.stopsInRow = stop ? sim.stopsInRow + 1 : 0;
      api.sfx('cue', stop ? 0.55 : 0.8, stop ? 0.75 : 1);
      rerender();
    } else if (s) {
      if (s.kind === 'go' && t > s.t0 + s.win + EXPIRY_GRACE_MS) {
        api.fail('Missed a GO', { x: CX, y: CY });
      } else if (s.kind === 'stop' && t > s.t0 + s.win) {
        sim.sig = null;
        sim.nextAt = t + api.gap(900);
        api.callout('Nice freeze', 'good');
        rerender();
      }
    }
  });

  usePointer({
    down: (p) => {
      const s = sim.sig;
      if (!s) return;
      if (s.kind === 'stop') {
        api.fail('Tapped on STOP', { x: CX, y: CY });
        return;
      }
      if (p.t > s.t0 + s.win) {
        api.fail('GO had just ended', { x: CX, y: CY }, Math.round(p.t - s.t0 - s.win));
        return;
      }
      sim.sig = null;
      sim.gos++;
      sim.nextAt = p.t + api.gap(1000);
      api.success(p.t - s.t0, { x: CX, y: CY });
      rerender();
    },
  });

  const s = sim.sig;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      <Tower />
      {s ? (
        <>
          {s.kind === 'go' ? <ApproachRing key={`r${s.id}`} x={CX} y={CY} size={280} t0={s.t0} window={s.win} color={ACCENT} /> : null}
          <Sprite key={s.id} x={CX} y={CY} size={300} t0={s.t0} appear={120}>
            {s.kind === 'go' ? (
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <Glyph shape="circle" size={260} color={ACCENT} />
                <View style={{ position: 'absolute' }}>
                  <Svg width={120} height={120} viewBox="0 0 100 100">
                    <Path d="M30 18 L84 50 L30 82 Z" fill="#06140D" />
                  </Svg>
                </View>
              </View>
            ) : (
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <Glyph shape="octagon" size={270} color={STOP_C} />
                <View style={{ position: 'absolute' }}>
                  <Svg width={130} height={130} viewBox="0 0 100 100">
                    {/* open palm */}
                    <Path d="M30 52 V26 a6 6 0 0 1 12 0 V46 M42 44 V18 a6 6 0 0 1 12 0 V44 M54 44 V22 a6 6 0 0 1 12 0 V48 M66 48 V32 a6 6 0 0 1 12 0 V60 C78 80 66 92 50 92 C36 92 28 84 22 70 L14 56 a6 6 0 0 1 10 -6 L30 58" stroke="#1A0408" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
              </View>
            )}
          </Sprite>
          <StageText x={CX} y={CY + 400} size={64} color={s.kind === 'go' ? ACCENT : STOP_C}>{s.kind === 'go' ? 'GO' : 'STOP'}</StageText>
        </>
      ) : (
        <StageText x={CX} y={CY + 400} size={40} color="rgba(255,255,255,0.35)">wait…</StageText>
      )}
    </>
  );
}

export default defineGame({
  id: 'green-light',
  level: 3,
  title: 'Green Light',
  rule: 'Tap on GO. Freeze on STOP.',
  hint: 'GO is a round light with a ▶. STOP is an octagon with a hand — do not touch it. Waiting taps are free.',
  category: 'go-no-go',
  inputs: ['tap'],
  rtBase: 270,
  accent: ACCENT,
  Component: GreenLight,
});

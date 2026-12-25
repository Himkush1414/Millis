/**
 * Level 3 — Green Light. A signal tower shows GO (round, ▶) or STOP (octagon, ✋).
 * Tap on GO, freeze on STOP. Shapes and words carry the meaning, never color alone.
 * Taps while the tower is dark are harmless here (warm-up kindness).
 */
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { ApproachRing, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, TOO_SOON_MS, type GameProps } from '../kit/types';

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
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 210, top: CY - 1130, width: 420, height: 1480 }}>
      <Svg width={420} height={1480} viewBox="0 -800 420 1480">
        <Path d="M120 -800V40M300 -800V40" stroke="#17153A" strokeWidth={16} />
        <Rect x={20} y={42} width={380} height={612} rx={80} fill="#17153A" />
        <Rect x={20} y={20} width={380} height={612} rx={80} fill="#6260BC" />
        <Path d="M100 27H320" stroke="#A9A6F2" strokeWidth={10} strokeLinecap="round" />
        <Rect x={52} y={56} width={316} height={540} rx={58} fill="#25234F" />
        <Circle cx={210} cy={326} r={158} fill="#100F30" />
        <Path d="M34 318C40 90 380 90 386 318L356 318C336 170 84 170 64 318Z" fill="#8683E0" />
        <Path d="M170 560H250" stroke="#4A4896" strokeWidth={14} strokeLinecap="round" />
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
        if (p.t - s.t0 < TOO_SOON_MS) return; // nobody can have seen it yet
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
        <StageText x={CX} y={CY + 400} size={40} color="rgba(255,255,255,0.88)">Wait...</StageText>
      )}
    </>
  );
}

export default defineGame({
  id: 'green-light',
  level: 3,
  title: 'Green Light',
  verb: 'Wait for go',
  rule: 'Tap on GO. Freeze on STOP.',
  hint: 'GO is round. STOP is an octagon with a hand. Tapping while you wait is free.',
  category: 'go-no-go',
  inputs: ['tap'],
  rtBase: 270,
  accent: ACCENT,
  tall: { area: [620, 390, 1060] },
  burst: 'chip',
  Component: GreenLight,
});

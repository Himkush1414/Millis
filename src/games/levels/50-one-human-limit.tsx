/**
 * Level 50 — One Human Limit. The final trial: five phases, each a different kind of
 * reaction at its peak — tap, go/no-go, Simon choice, false-start discipline, pure speed.
 * A phase chime and banner announce every change. Clear all of them to finish Millis.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { ApproachRing, Backdrop, Glyph, Orb, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const PRISM = ['#7CF7FF', '#FF7CF2', '#FFD45E', '#7CF29A', '#EAF6FF'];
const CX = STAGE_W / 2;
const CY = 720;
const R = 64;

type Kind = 'spark' | 'gonogo' | 'arrow' | 'lights' | 'core';
const PHASES: { kind: Kind; name: string }[] = [
  { kind: 'spark', name: 'SPARK' },
  { kind: 'gonogo', name: 'GO / STOP' },
  { kind: 'arrow', name: 'POINT' },
  { kind: 'lights', name: 'LIGHTS OUT' },
  { kind: 'core', name: 'THE LIMIT' },
];

interface Trial {
  id: number;
  kind: Kind;
  preAt: number; // taps after this and before t0 are false starts
  t0: number; // the stimulus
  win: number;
  nogo: boolean; // no tap expected (STOP / abort)
  pos: Point; // spark position
  side: 'L' | 'R'; // arrow placement
  dir: 'L' | 'R'; // arrow direction
  pulses: number[]; // core pre-pulses
}

function Lights({ tr }: { tr: Trial }) {
  const clock = useClock();
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <LightDot key={i} i={i} tr={tr} clock={clock} />
      ))}
    </>
  );
}
function LightDot({ i, tr, clock }: { i: number; tr: Trial; clock: ReturnType<typeof useClock> }) {
  const on = tr.preAt + (i * (tr.t0 - tr.preAt - 300)) / 5;
  const st = useAnimatedStyle(() => {
    const t = clock.value;
    const lit = t >= on && t < tr.t0;
    const blink = tr.nogo && t >= tr.t0 && t < tr.t0 + 700 ? (Math.floor((t - tr.t0) / 140) % 2 === 0 ? 1 : 0.2) : 0;
    return { opacity: lit ? 1 : blink, backgroundColor: blink > 0 ? '#FFB020' : '#FF5D73' };
  });
  const x = CX + (i - 2) * 140;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 56, top: CY - 56, width: 112, height: 112, borderRadius: 56, borderWidth: 5, borderColor: 'rgba(255,255,255,0.3)' }}>
      <Animated.View style={[{ position: 'absolute', left: 8, top: 8, width: 86, height: 86, borderRadius: 43 }, st]} />
    </View>
  );
}

function AbortLabel({ at }: { at: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => ({ opacity: clock.value >= at ? 1 : 0 }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: CY + 160, width: STAGE_W, height: 120 }, st]}>
      <StageText x={CX} y={40} size={64} color="#FFB020">! ABORT !</StageText>
    </Animated.View>
  );
}

function CoreGlow({ tr }: { tr: Trial }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    let g = 0.1;
    for (const p of tr.pulses) {
      const k = (clock.value - p) / 180;
      if (k >= 0 && k < 1) g = Math.max(g, 0.45 * (1 - k));
    }
    if (clock.value >= tr.t0) g = 1;
    return { opacity: 0.3 + 0.7 * g, transform: [{ scale: 1 + 0.3 * g }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 130, top: CY - 130, width: 260, height: 260, borderRadius: 130, backgroundColor: '#FFD45E' }, st]} />;
}

function OneHumanLimit({ api }: GameProps) {
  const rerender = useRerender();
  const per = Math.max(1, Math.ceil(api.target / PHASES.length));
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt + 600, id: 0, phase: -1, done: 0, cued: 0 }));

  const phaseOf = (done: number) => Math.min(PHASES.length - 1, Math.floor(done / per));

  useTicker((t) => {
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const ph = phaseOf(sim.done);
      if (ph !== sim.phase) {
        sim.phase = ph;
        api.play('g_final-pulse_phase', 1);
        api.callout(`PHASE ${ph + 1} · ${(PHASES[ph] as { name: string }).name}`, 'info');
        sim.nextAt = t + 1100; // let the banner land
        rerender();
        return;
      }
      const kind = (PHASES[ph] as { kind: Kind }).kind;
      const base: Trial = {
        id: ++sim.id,
        kind,
        preAt: t,
        t0: t,
        win: api.window(kind === 'arrow' ? 420 : kind === 'gonogo' ? 300 : kind === 'spark' ? 260 : 230),
        nogo: false,
        pos: { x: api.rng.range(PLAY.left + R, PLAY.right - R), y: api.rng.range(PLAY.top + 200, PLAY.bottom - R) },
        side: api.rng.chance(0.5) ? 'L' : 'R',
        dir: api.rng.chance(0.5) ? 'L' : 'R',
        pulses: [],
      };
      if (kind === 'gonogo') base.nogo = api.rng.chance(0.3);
      if (kind === 'lights') {
        base.t0 = t + 1400 + api.rng.range(200, 1200);
        base.nogo = api.rng.chance(0.18);
      }
      if (kind === 'core') {
        base.t0 = t + api.rng.range(900, 2600);
        const k = api.rng.int(0, 2);
        for (let i = 0; i < k; i++) base.pulses.push(api.rng.range(t + 200, base.t0 - 350));
      }
      sim.tr = base;
      if (kind !== 'lights' && kind !== 'core') api.sfx('cue', 0.6);
      rerender();
      return;
    }
    if (!tr) return;
    if (tr.t0 > tr.preAt && t >= tr.t0 && sim.cued !== tr.id) {
      sim.cued = tr.id;
      api.sfx(tr.nogo ? 'miss' : 'cue', tr.nogo ? 0.4 : 0.9);
    }
    if (tr.nogo && t > tr.t0 + tr.win) {
      sim.tr = null;
      sim.nextAt = t + api.gap(500);
      api.callout('Held', 'good');
      rerender();
      return;
    }
    if (!tr.nogo && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) api.fail('Too slow at the limit', tr.kind === 'spark' ? tr.pos : { x: CX, y: CY });
  });

  usePointer({
    down: (p) => {
      const tr = sim.tr;
      if (!tr || p.t < tr.preAt) return;
      const here = tr.kind === 'spark' ? tr.pos : { x: CX, y: CY };
      if (p.t < tr.t0) {
        api.fail(tr.kind === 'core' && tr.pulses.some((x) => p.t >= x && p.t < x + 400) ? 'A pre-pulse fooled you' : 'False start', here);
        return;
      }
      if (tr.nogo) {
        api.fail(tr.kind === 'gonogo' ? 'That was STOP' : 'That was an ABORT', here);
        return;
      }
      if (tr.kind === 'spark' && dist(p, tr.pos) > R * 1.4) {
        api.fail('Missed the spark', p);
        return;
      }
      if (tr.kind === 'arrow' && (p.x < CX ? 'L' : 'R') !== tr.dir) {
        api.fail('Follow where it POINTS', here);
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Just past the limit', here, Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.tr = null;
      sim.done++;
      sim.nextAt = p.t + api.gap(650) + (phaseOf(sim.done) !== sim.phase ? 400 : 0);
      api.success(p.t - tr.t0, here);
      rerender();
    },
  });

  const tr = sim.tr;
  const color = PRISM[Math.max(0, sim.phase) % PRISM.length] as string;
  return (
    <>
      <Backdrop motif="stars" color={color} />
      <StageText x={CX} y={1250} size={34} color={color}>
        {sim.phase >= 0 ? `PHASE ${sim.phase + 1}/5 · ${(PHASES[sim.phase] as { name: string }).name}` : 'ONE HUMAN LIMIT'}
      </StageText>
      {tr?.kind === 'spark' ? (
        <>
          <ApproachRing key={`r${tr.id}`} x={tr.pos.x} y={tr.pos.y} size={R * 2} t0={tr.t0} window={tr.win} color={color} />
          <Sprite key={tr.id} x={tr.pos.x} y={tr.pos.y} size={R * 2.4} t0={tr.t0}>
            <Orb size={R * 2} color={color} />
          </Sprite>
        </>
      ) : null}
      {tr?.kind === 'gonogo' ? (
        <Sprite key={tr.id} x={CX} y={CY} size={300} t0={tr.t0} appear={80}>
          <Glyph shape={tr.nogo ? 'octagon' : 'circle'} size={260} color={tr.nogo ? '#FF5D73' : '#7CF29A'} />
        </Sprite>
      ) : null}
      {tr?.kind === 'gonogo' ? <StageText x={CX} y={CY + 230} size={56} color={tr.nogo ? '#FF5D73' : '#7CF29A'}>{tr.nogo ? 'STOP' : 'GO'}</StageText> : null}
      {tr?.kind === 'arrow' ? (
        <Sprite key={tr.id} x={tr.side === 'L' ? STAGE_W * 0.27 : STAGE_W * 0.73} y={CY} size={260} t0={tr.t0} appear={70}>
          <Glyph shape="arrow" size={220} color={color} rotate={tr.dir === 'R' ? 0 : 180} />
        </Sprite>
      ) : null}
      {tr?.kind === 'lights' ? <Lights key={tr.id} tr={tr} /> : null}
      {tr?.kind === 'lights' && tr.nogo ? <AbortLabel key={`a${tr.id}`} at={tr.t0} /> : null}
      {tr?.kind === 'core' ? (
        <>
          <CoreGlow key={tr.id} tr={tr} />
          <Sprite key={`s${tr.id}`} x={CX} y={CY} size={320} t0={tr.t0} appear={50}>
            <Glyph shape="star" size={300} color="#FFF3C9" />
          </Sprite>
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'final-pulse',
  level: 50,
  title: 'One Human Limit',
  rule: 'The final trial: every kind of reaction, one last time.',
  hint: 'Five phases: tap sparks · GO not STOP · tap where the arrow points · wait for lights out (not an abort) · the limit core. A chime marks each new phase.',
  category: 'finale',
  inputs: ['tap'],
  rtBase: 240,
  accent: '#EAF6FF',
  extraSounds: ['g_final-pulse_phase'],
  Component: OneHumanLimit,
});

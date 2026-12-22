/**
 * Level 37 — Liar Lights. A sign flips in saying NOW or WAIT. Upright signs tell the truth.
 * UPSIDE-DOWN signs lie: an upside-down WAIT means NOW, an upside-down NOW means WAIT.
 * Act only on a true NOW.
 */
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts } from '@/theme/tokens';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#7CF7FF';
const CX = STAGE_W / 2;
const CY = 660;

interface Sign {
  id: number;
  word: 'NOW' | 'WAIT';
  flipped: boolean;
  t0: number;
  win: number;
}

const isGo = (s: Sign) => (s.word === 'NOW') !== s.flipped;

function SignView({ s, spin }: { s: Sign; spin: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - s.t0) / spin));
    const end = s.flipped ? 180 : 0;
    return { transform: [{ rotate: `${end + (1 - k) * 540}deg` }, { scale: 0.6 + 0.4 * k }], opacity: k };
  });
  const now = s.word === 'NOW';
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 260, top: CY - 150, width: 520, height: 300, borderRadius: 40, borderWidth: 10, borderColor: now ? '#7CF29A' : '#FFB020', backgroundColor: '#0A0F1E', alignItems: 'center', justifyContent: 'center' }, st]}>
      {/* the bar under the word makes orientation obvious at a glance */}
      <Text style={{ fontFamily: fonts.display, fontSize: 130, color: '#F2FBFF', letterSpacing: 6 }}>{s.word}</Text>
      <View style={{ position: 'absolute', bottom: 30, width: 300, height: 14, borderRadius: 7, backgroundColor: now ? '#7CF29A' : '#FFB020' }} />
    </Animated.View>
  );
}

function LiarLights({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ s: null as Sign | null, nextAt: api.firstEventAt, id: 0 }));
  const lieRate = 0.35 + 0.25 * api.d.complexity;
  const spin = 260 - 120 * api.d.complexity;

  useTicker((t) => {
    const s = sim.s;
    if (!s && t >= sim.nextAt && api.isActive()) {
      const flipped = sim.id > 0 && api.rng.chance(lieRate);
      const go = api.rng.chance(0.55);
      const word: Sign['word'] = go !== flipped ? 'NOW' : 'WAIT';
      sim.s = { id: ++sim.id, word, flipped, t0: t, win: api.window() + spin };
      api.sfx('cue', 0.6);
      rerender();
      return;
    }
    if (!s) return;
    if (isGo(s) && t > s.t0 + s.win + EXPIRY_GRACE_MS) api.fail(s.flipped ? 'An upside-down WAIT means NOW' : 'Missed a true NOW', { x: CX, y: CY });
    if (!isGo(s) && t > s.t0 + s.win) {
      sim.s = null;
      sim.nextAt = t + api.gap(500);
      api.callout('Held steady', 'good');
      rerender();
    }
  });

  usePointer({
    down: (p) => {
      const s = sim.s;
      if (!s || p.t < s.t0 + spin * 0.5) return; // the sign is still spinning in: ignored
      if (!isGo(s)) {
        api.fail(s.flipped ? 'Upside-down NOW is a lie — it meant WAIT' : 'The sign said WAIT', { x: CX, y: CY });
        return;
      }
      if (p.t > s.t0 + s.win) {
        api.fail('A hair too late', { x: CX, y: CY }, Math.round(p.t - s.t0 - s.win));
        return;
      }
      sim.s = null;
      sim.nextAt = p.t + api.gap(700);
      api.success(Math.max(0, p.t - s.t0 - spin), { x: CX, y: CY });
      rerender();
    },
  });

  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      {sim.s ? <SignView key={sim.s.id} s={sim.s} spin={spin} /> : null}
      <StageText x={CX} y={1080} size={32} color="rgba(255,255,255,0.5)">upright = truth · upside-down = lie</StageText>
    </>
  );
}

export default defineGame({
  id: 'liar-lights',
  level: 37,
  title: 'Liar Lights',
  rule: 'The sign says NOW or WAIT. Upside-down signs lie.',
  hint: 'Tap on an upright NOW. An upside-down sign means the opposite: upside-down WAIT = tap, upside-down NOW = hold still.',
  category: 'fake-out',
  inputs: ['tap'],
  rtBase: 480,
  accent: ACCENT,
  Component: LiarLights,
});

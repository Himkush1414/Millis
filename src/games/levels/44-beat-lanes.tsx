/**
 * Level 44 — Beat Lanes. Notes fall down four lanes. Tap a lane exactly as its note crosses
 * the line. Chords need two lanes at once. Off-beat taps, empty-lane taps and missed notes
 * all end the run.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import type { SoundName } from '@/audio';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { mix } from '@/theme/tokens';
import { Glyph, INK, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const LANES = 4;
const LANE_W = STAGE_W / LANES;
const LINE_Y = 1120;
const TOP_Y = 140;
const COLORS = ['#7CF7FF', '#FF7CF2', '#FFD45E', '#7CF29A'];
const SHAPES: Shape[] = ['diamond', 'circle', 'square', 'triangle'];
const NOTE = 118;
const PAD = 184;

interface Note {
  id: number;
  lane: number;
  at: number;
  hit: boolean;
}

function NoteView({ n, travel, lineY }: { n: Note; travel: number; lineY: number }) {
  const clock = useClock();
  const at = n.at; // capture the number, not the note: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const k = (clock.value - (at - travel)) / travel;
    return { opacity: k < -0.02 ? 0 : 1, transform: [{ translateY: TOP_Y + (lineY - TOP_Y) * k - NOTE / 2 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: LANE_W * n.lane + LANE_W / 2 - NOTE / 2, top: 0, width: NOTE, height: NOTE }, st]}>
      <Glyph shape={SHAPES[n.lane] as Shape} size={NOTE} color={COLORS[n.lane] as string} />
    </Animated.View>
  );
}

function BeatLanes({ api }: GameProps) {
  const rerender = useRerender();
  const lineY = LINE_Y + api.extra * 0.85; // a taller screen is a longer run-up, in the same time
  const tol = Math.round(35 + 25 * api.d.factor);
  const travel = 1150 / Math.sqrt(api.d.speed) + 200;
  const sim = useSim(() => {
    const notes: Note[] = [];
    const period = 520 / Math.sqrt(api.d.speed) + 120;
    let t = api.firstEventAt + travel + 300;
    let id = 0;
    let last = -1;
    while (notes.length < api.target + 2) {
      let lane = api.rng.int(0, LANES - 1);
      if (lane === last) lane = (lane + api.rng.int(1, 3)) % LANES;
      notes.push({ id: ++id, lane, at: t, hit: false });
      if (api.rng.chance(0.15 + 0.35 * api.d.complexity) && notes.length > 3) {
        const other = (lane + api.rng.int(1, 3)) % LANES;
        notes.push({ id: ++id, lane: other, at: t, hit: false });
      }
      last = lane;
      t += period * api.rng.pick([1, 1, 1, 0.5, 2]);
    }
    return { notes };
  });

  useTicker((t) => {
    if (!api.isActive()) return;
    for (const n of sim.notes) {
      if (!n.hit && t > n.at + tol + EXPIRY_GRACE_MS) {
        api.fail('Missed a note', { x: LANE_W * n.lane + LANE_W / 2, y: lineY });
        return;
      }
    }
  });

  usePointer({
    down: (p) => {
      const lane = Math.max(0, Math.min(LANES - 1, Math.floor(p.x / LANE_W)));
      const at = { x: LANE_W * lane + LANE_W / 2, y: lineY };
      let best: Note | null = null;
      for (const n of sim.notes) {
        if (n.hit || n.lane !== lane) continue;
        if (!best || Math.abs(n.at - p.t) < Math.abs(best.at - p.t)) best = n;
      }
      if (!best || Math.abs(best.at - p.t) > tol * 3) {
        api.fail('Tapped an empty lane', at);
        return;
      }
      const err = Math.round(p.t - best.at);
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `${-err} ms early` : `${err} ms late`, at, err > 0 ? err - tol : undefined);
        return;
      }
      best.hit = true;
      api.play(`g_beat-lanes_lane${lane}` as SoundName, 0.8);
      api.onTime(err, tol, at);
      rerender();
    },
  });

  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: lineY - 14, width: STAGE_W, height: 28, backgroundColor: 'rgba(20,16,46,0.55)' }} />
      {COLORS.map((c, i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left: LANE_W * i + LANE_W / 2 - PAD / 2, top: lineY - PAD / 2, width: PAD, height: PAD + 16, borderRadius: 40, backgroundColor: mix(c, INK, 0.72) }}>
          <View style={{ width: PAD, height: PAD, borderRadius: 40, borderWidth: 14, borderColor: c, backgroundColor: mix(c, INK, 0.55), alignItems: 'center', justifyContent: 'center' }}>
            <Glyph shape={SHAPES[i] as Shape} size={NOTE} color={mix(c, INK, 0.25)} outline strokeWidth={9} />
          </View>
        </View>
      ))}
      {sim.notes.filter((n) => !n.hit).map((n) => (
        <NoteView key={n.id} n={n} travel={travel} lineY={lineY} />
      ))}
    </>
  );
}

export default defineGame({
  id: 'beat-lanes',
  level: 44,
  title: 'Beat Lanes',
  verb: 'Play the notes',
  rule: 'Tap each lane as its note hits the line.',
  hint: 'Right on the line. Two notes together need two fingers.',
  category: 'rhythm',
  inputs: ['tap', 'multi-touch'],
  rtBase: 260,
  targetScale: 1.3,
  accent: '#7CF7FF',
  tall: { spread: 0.85 },
  burst: 'dot',
  extraSounds: ['g_beat-lanes_lane0', 'g_beat-lanes_lane1', 'g_beat-lanes_lane2', 'g_beat-lanes_lane3'],
  Component: BeatLanes,
});

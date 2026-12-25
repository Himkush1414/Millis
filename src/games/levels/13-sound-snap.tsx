/**
 * Level 13 — Sound Snap. Tap only when you HEAR the snap. Silent flashes are decoys.
 * Accessibility: with "visual sound cues" on (or the game muted), each real snap also shows
 * a sound-wave symbol — a shape the silent decoys never have — so it stays fully playable.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { Audio } from '@/audio';
import { requestFlash } from '@/engine/flashGuard';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, TOO_SOON_MS, type GameProps } from '../kit/types';

const ACCENT = '#FF6B9A';
const CX = STAGE_W / 2;
const CY = 640;

interface Ev {
  id: number;
  kind: 'snap' | 'decoy';
  t0: number;
  win: number;
}

function Speaker() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 150, top: CY - 150 }}>
      <Svg width={300} height={300} viewBox="0 0 100 100">
        <Path d="M20 38 H36 L56 20 V80 L36 62 H20 Z" fill="#FFE1E9" stroke="#FFE1E9" strokeWidth={6} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

function Flash({ t0, soft }: { t0: number; soft: boolean }) {
  const clock = useClock();
  const dur = soft ? 420 : 200;
  const st = useAnimatedStyle(() => {
    const k = (clock.value - t0) / dur;
    return { opacity: k < 0 || k > 1 ? 0 : (soft ? 0.35 : 0.85) * (1 - k) };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 60, top: CY - 420, width: STAGE_W - 120, height: 840, borderRadius: 60, backgroundColor: '#FFE3EE' }, st]} />;
}

function Waves() {
  return (
    <Svg width={300} height={300} viewBox="0 0 100 100">
      <Path d="M62 36 Q70 50 62 64 M72 28 Q84 50 72 72 M82 20 Q98 50 82 80" stroke="#FFE066" strokeWidth={8} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function SoundSnap({ api }: GameProps) {
  const rerender = useRerender();
  const visual = api.visualSoundCues || Audio.isMuted();
  const sim = useSim(() => ({ ev: null as Ev | null, flashes: [] as number[], nextAt: api.firstEventAt + 400, id: 0, snaps: 0, lastOk: -1e9 }));
  const decoyRate = 0.3 + 0.35 * api.d.complexity;

  useTicker((t) => {
    const e = sim.ev;
    if (e && e.kind === 'snap' && t > e.t0 + e.win + EXPIRY_GRACE_MS) {
      api.fail('Missed the snap', { x: CX, y: CY });
      return;
    }
    if (e && e.kind === 'decoy' && t > e.t0 + e.win) {
      sim.ev = null;
      rerender();
    }
    if (!sim.ev && t >= sim.nextAt && api.isActive()) {
      const decoy = sim.snaps > 0 && api.rng.chance(decoyRate) && requestFlash();
      const kind = decoy ? 'decoy' : 'snap';
      sim.ev = { id: ++sim.id, kind, t0: t, win: kind === 'snap' ? api.window() + (sim.snaps ? 0 : 500) : 380 };
      if (kind === 'snap') api.play('g_sound-snap_snap', 1);
      else sim.flashes = [...sim.flashes.slice(-2), t];
      sim.nextAt = t + api.gap(1300) + (kind === 'snap' ? 0 : 200);
      rerender();
    }
  });

  usePointer({
    down: (p) => {
      const e = sim.ev;
      if (!e) {
        if (p.t - sim.lastOk < 450) return; // a second touch right after a hit is forgiven
        api.fail('Tapped before the snap', { x: CX, y: CY });
        return;
      }
      if (e.kind === 'decoy') {
        if (p.t - e.t0 < TOO_SOON_MS) return; // nobody can have seen it yet
        api.fail('That flash was silent', { x: CX, y: CY });
        return;
      }
      if (p.t < e.t0) return;
      if (p.t > e.t0 + e.win) {
        api.fail('Heard it, but a touch too slow', { x: CX, y: CY }, Math.round(p.t - e.t0 - e.win));
        return;
      }
      sim.ev = null;
      sim.snaps++;
      sim.lastOk = p.t;
      sim.nextAt = Math.max(sim.nextAt, p.t + api.gap(900));
      api.success(p.t - e.t0, { x: CX, y: CY });
      rerender();
    },
  });

  const e = sim.ev;
  return (
    <>
      <Speaker />
      {sim.flashes.map((f) => (
        <Flash key={f} t0={f} soft={api.reduceFlashing} />
      ))}
      {e && e.kind === 'snap' && visual ? (
        <Sprite key={e.id} x={CX + 40} y={CY} size={300} t0={e.t0} appear={90} fadeAt={e.t0 + 500}>
          <Waves />
        </Sprite>
      ) : null}
      <StageText x={CX} y={CY + 330} size={36} color="rgba(255,255,255,0.88)">
        {visual ? 'Tap on the sound wave' : 'Listen'}
      </StageText>
    </>
  );
}

export default defineGame({
  id: 'sound-snap',
  level: 13,
  title: 'Sound Snap',
  verb: 'Listen',
  rule: 'Tap only when you HEAR the snap.',
  hint: 'Sound on! Silent flashes are traps. Playing quietly? Turn on visual sound cues in Settings.',
  category: 'audio',
  inputs: ['audio', 'tap'],
  rtBase: 285,
  needsSound: true,
  accent: ACCENT,
  tall: { area: [500, 440, 1010] },
  burst: 'chip',
  extraSounds: ['g_sound-snap_snap'],
  Component: SoundSnap,
});

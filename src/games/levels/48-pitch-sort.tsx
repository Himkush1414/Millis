/**
 * Level 48 — Pitch Sort. A tone plays: HIGH → tap the top half, LOW → tap the bottom half.
 * A decoy arrow flashes with each tone and often points the wrong way — trust your ears.
 * Accessibility: with visual sound cues on (or muted), a ♪ HIGH / ♪ LOW label shows the tone.
 */
import { View } from 'react-native';
import { Audio } from '@/audio';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#E08CFF';
const MID = STAGE_H / 2;

interface Tone {
  id: number;
  high: boolean;
  arrowUp: boolean;
  t0: number;
  win: number;
}

function PitchSort({ api }: GameProps) {
  const rerender = useRerender();
  const visual = api.visualSoundCues || Audio.isMuted();
  const sim = useSim(() => ({ tone: null as Tone | null, nextAt: api.firstEventAt + 400, id: 0 }));
  const lieRate = 0.4 + 0.3 * api.d.complexity;

  useTicker((t) => {
    const tn = sim.tone;
    if (!tn && t >= sim.nextAt && api.isActive()) {
      const high = api.rng.chance(0.5);
      const arrowUp = api.rng.chance(lieRate) ? !high : high;
      sim.tone = { id: ++sim.id, high, arrowUp, t0: t, win: api.window() };
      api.play(high ? 'g_pitch-sort_high' : 'g_pitch-sort_low', 1);
      rerender();
    } else if (tn && t > tn.t0 + tn.win + EXPIRY_GRACE_MS) {
      api.fail(`Too slow — that was a ${tn.high ? 'HIGH' : 'LOW'} tone`, { x: STAGE_W / 2, y: MID });
    }
  });

  usePointer({
    down: (p) => {
      const tn = sim.tone;
      if (!tn) return;
      const top = p.y < MID;
      const at = { x: STAGE_W / 2, y: top ? MID / 2 : MID * 1.5 };
      if (top !== tn.high) {
        api.fail(top === tn.arrowUp && tn.arrowUp !== tn.high ? 'You followed the arrow — listen to the pitch' : `That was a ${tn.high ? 'HIGH' : 'LOW'} tone`, at);
        return;
      }
      if (p.t > tn.t0 + tn.win) {
        api.fail('Right half, a bit late', at, Math.round(p.t - tn.t0 - tn.win));
        return;
      }
      sim.tone = null;
      sim.nextAt = p.t + api.gap(1000);
      api.success(p.t - tn.t0, at);
      rerender();
    },
  });

  const tn = sim.tone;
  return (
    <>
      <Backdrop motif="waves" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 60, top: MID - 2, width: STAGE_W - 120, height: 4, backgroundColor: 'rgba(255,255,255,0.3)' }} />
      <StageText x={STAGE_W / 2} y={MID / 2} size={46} color="rgba(255,255,255,0.35)">HIGH</StageText>
      <StageText x={STAGE_W / 2} y={MID * 1.5} size={46} color="rgba(255,255,255,0.35)">LOW</StageText>
      {tn ? (
        <Sprite key={tn.id} x={STAGE_W / 2} y={MID} size={220} t0={tn.t0} appear={70} fadeAt={tn.t0 + 350}>
          <Glyph shape="arrow" size={200} color="#FFB020" rotate={tn.arrowUp ? -90 : 90} />
        </Sprite>
      ) : null}
      {tn && visual ? (
        <StageText x={STAGE_W - 170} y={tn.high ? 230 : STAGE_H - 230} size={44} color={ACCENT}>{tn.high ? '♪ HIGH' : '♪ LOW'}</StageText>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'pitch-sort',
  level: 48,
  title: 'Pitch Sort',
  rule: 'High tone: tap the top. Low tone: tap the bottom.',
  hint: 'Sound on! Listen to each tone: high = top half, low = bottom half. The orange arrow often lies. No sound? Visual sound cues show ♪ HIGH or ♪ LOW.',
  category: 'audio',
  inputs: ['audio', 'tap'],
  rtBase: 420,
  needsSound: true,
  accent: ACCENT,
  extraSounds: ['g_pitch-sort_high', 'g_pitch-sort_low'],
  Component: PitchSort,
});

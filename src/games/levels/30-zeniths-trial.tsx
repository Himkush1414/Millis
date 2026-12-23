/**
 * Level 30 — Zenith's Trial, the end of Legendary. Zenith stands on the summit and tests you in
 * three acts, one new rule each: a star means tap its side; a moon means wait; a hollow star
 * means tap the other side. Every new rule is announced, and its first use follows at once.
 */
import { View } from 'react-native';
import { Character } from '@/characters/Character';
import type { Expression } from '@/characters/cast';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { ApproachRing, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD45E';
const MOON = '#C9BCFF';
const HOLLOW = '#FFFFFF';
const PAD_X = { L: 150, R: STAGE_W - 150 } as const;
const PAD_Y = 830;
const BODY = 540;
const ACTS: { says: string; face: Expression }[] = [
  { says: 'Star: tap its side', face: 'idle' },
  { says: 'Moon: do not tap', face: 'determined' },
  { says: 'Hollow star: the other side', face: 'wow' },
];
const ANNOUNCE_MS = 1300;

type Kind = 'star' | 'moon' | 'hollow';
type Side = 'L' | 'R';
interface Trial {
  id: number;
  kind: Kind;
  side: Side;
  t0: number;
  win: number;
}

const other = (s: Side): Side => (s === 'L' ? 'R' : 'L');
export const answerOf = (tr: Pick<Trial, 'kind' | 'side'>): Side | null => (tr.kind === 'moon' ? null : tr.kind === 'hollow' ? other(tr.side) : tr.side);

function ZenithsTrial({ api }: GameProps) {
  const rerender = useRerender();
  const actNow = () => Math.min(ACTS.length - 1, Math.floor((ACTS.length * api.progress()) / api.target));
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt, id: 0, act: 0, fresh: false, moons: 0 }));

  useTicker((t) => {
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const act = actNow();
      if (act !== sim.act) {
        sim.act = act;
        sim.fresh = true;
        sim.nextAt = t + ANNOUNCE_MS;
        api.play('g_zeniths-trial_act', 0.9);
        rerender();
        return;
      }
      // The first trial of an act is its new rule. After that they mix, never three moons in a row.
      let kind: Kind = 'star';
      if (sim.fresh) kind = act === 1 ? 'moon' : 'hollow';
      else if (act > 0 && sim.moons < 2 && api.rng.chance(0.28)) kind = 'moon';
      else if (act === 2 && api.rng.chance(0.45)) kind = 'hollow';
      sim.fresh = false;
      sim.moons = kind === 'moon' ? sim.moons + 1 : 0;
      sim.tr = { id: ++sim.id, kind, side: api.rng.chance(0.5) ? 'L' : 'R', t0: t, win: api.window(kind === 'hollow' ? 480 : 430) };
      api.sfx('cue', 0.7, kind === 'moon' ? 0.8 : 1);
      rerender();
      return;
    }
    if (!tr) return;
    if (tr.kind === 'moon') {
      if (t <= tr.t0 + tr.win) return;
      sim.tr = null;
      sim.nextAt = t + api.gap(450);
      rerender();
    } else if (t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail(tr.kind === 'hollow' ? 'Too slow. Hollow means the other side' : 'Too slow for Zenith', { x: PAD_X[tr.side], y: PAD_Y });
    }
  });

  usePointer({
    down: (p) => {
      const tr = sim.tr;
      if (!tr) return;
      const side: Side = p.x < STAGE_W / 2 ? 'L' : 'R';
      const want = answerOf(tr);
      const at = { x: PAD_X[side], y: PAD_Y };
      if (want === null) {
        api.fail('That was a moon. Moons mean wait', at);
        return;
      }
      if (side !== want) {
        api.fail(tr.kind === 'hollow' ? 'Hollow means the OTHER side' : 'Tap the side with the star', at);
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Right side, a breath late', at, Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.tr = null;
      sim.nextAt = p.t + api.gap(620);
      api.success(p.t - tr.t0, at);
      rerender();
    },
  });

  const tr = sim.tr;
  const act = ACTS[sim.act] as (typeof ACTS)[number];
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: (STAGE_W - BODY) / 2, top: 424 }}>
        <Character id="zenith" expression={act.face} size={BODY} still />
      </View>
      {(['L', 'R'] as const).map((s) => (
        <View key={s} pointerEvents="none" style={{ position: 'absolute', left: PAD_X[s] - 118, top: PAD_Y - 118, width: 236, height: 250, borderRadius: 125, backgroundColor: '#24124F' }}>
          <View style={{ width: 236, height: 236, borderRadius: 118, borderWidth: 14, borderColor: '#8E6BE0', backgroundColor: '#3B2180' }} />
        </View>
      ))}
      {tr ? (
        <>
          {tr.kind === 'moon' ? null : <ApproachRing key={`r${tr.id}`} x={PAD_X[tr.side]} y={PAD_Y} size={236} t0={tr.t0} window={tr.win} color="#FFFFFF" />}
          <Sprite key={tr.id} x={PAD_X[tr.side]} y={PAD_Y} size={190} t0={tr.t0} appear={70}>
            <Glyph shape={tr.kind === 'moon' ? 'moon' : 'star'} size={176} color={tr.kind === 'star' ? ACCENT : tr.kind === 'moon' ? MOON : HOLLOW} outline={tr.kind === 'hollow'} strokeWidth={9} />
          </Sprite>
        </>
      ) : null}
      <StageText x={STAGE_W / 2} y={360} size={44} color={sim.act === 0 ? '#FFFFFF' : ACCENT}>{act.says}</StageText>
    </>
  );
}

export default defineGame({
  id: 'zeniths-trial',
  level: 30,
  title: "Zenith's Trial",
  verb: 'Prove it',
  rule: "Tap the star's side. Moons mean wait.",
  hint: 'Three acts. Zenith adds a rule in each one and tells you first.',
  category: 'finale',
  inputs: ['tap'],
  rtBase: 430,
  accent: ACCENT,
  tall: { area: [850, 320, 980] },
  burst: 'spark',
  extraSounds: ['g_zeniths-trial_act'],
  Component: ZenithsTrial,
});

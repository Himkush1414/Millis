/**
 * Level 49 — Task Switch. Two numbers appear inside a frame. ROUND frame: tap the BIGGER
 * number. SQUARE frame: tap the SMALLER one. The rule switches without warning.
 */
import { Text, View } from 'react-native';
import { fonts } from '@/theme/tokens';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { DrainBar, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ROUND = '#7CF7FF';
const SQUARE = '#FFB020';
const CY = 700;
const BOX = 560;
const NUM_X = [STAGE_W / 2 - 150, STAGE_W / 2 + 150];

interface Trial {
  id: number;
  round: boolean;
  nums: [number, number];
  t0: number;
  win: number;
}

function TaskSwitch({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt, id: 0, round: true }));
  const switchRate = 0.3 + 0.3 * api.d.complexity;

  useTicker((t) => {
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      if (sim.id > 0 && api.rng.chance(switchRate)) sim.round = !sim.round;
      const a = api.rng.int(10, 89);
      const gap = Math.max(1, Math.round(api.rng.range(1, 30) * (1.2 - api.d.complexity)));
      const b = a + gap <= 99 && (a - gap < 1 || api.rng.chance(0.5)) ? a + gap : a - gap;
      const nums: [number, number] = api.rng.chance(0.5) ? [a, b] : [b, a];
      sim.tr = { id: ++sim.id, round: sim.round, nums, t0: t, win: api.window() };
      api.sfx('cue', 0.5, sim.round ? 1.1 : 0.9);
      rerender();
    } else if (tr && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail(`Too slow — ${tr.round ? 'round means BIGGER' : 'square means SMALLER'}`, { x: STAGE_W / 2, y: CY });
    }
  });

  usePointer({
    down: (p) => {
      const tr = sim.tr;
      if (!tr || Math.abs(p.y - CY) > BOX / 2 + 60) return;
      const i = p.x < STAGE_W / 2 ? 0 : 1;
      const at = { x: NUM_X[i] as number, y: CY };
      const mine = tr.nums[i];
      const other = tr.nums[1 - i] as number;
      const correct = tr.round ? mine > other : mine < other;
      if (!correct) {
        api.fail(tr.round ? 'Round frame — tap the BIGGER number' : 'Square frame — tap the SMALLER number', at);
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Right number, a bit late', at, Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.tr = null;
      sim.nextAt = p.t + api.gap(550);
      api.success(p.t - tr.t0, at);
      rerender();
    },
  });

  const tr = sim.tr;
  return (
    <>
      <StageText x={STAGE_W / 2} y={230} size={32} color="rgba(255,255,255,0.88)">○ round → BIGGER · □ square → SMALLER</StageText>
      {tr ? (
        <>
          <Sprite key={tr.id} x={STAGE_W / 2} y={CY} size={BOX + 20} t0={tr.t0} appear={90}>
            <View style={{ position: 'absolute', top: 104, width: BOX, height: BOX * 0.72, borderRadius: tr.round ? BOX : 24, backgroundColor: tr.round ? '#1B5E8A' : '#8A4A12' }} />
            <View style={{ width: BOX, height: BOX * 0.72, borderRadius: tr.round ? BOX : 24, borderWidth: 30, borderColor: tr.round ? ROUND : SQUARE, backgroundColor: '#FFF6E4', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
              {tr.nums.map((n, i) => (
                <Text key={i} style={{ fontFamily: fonts.monoBold, fontSize: 140, color: '#14245C' }}>{n}</Text>
              ))}
            </View>
          </Sprite>
          <DrainBar key={`d${tr.id}`} x={STAGE_W / 2} y={CY + BOX / 2 + 40} width={520} t0={tr.t0} dur={tr.win} color={tr.round ? ROUND : SQUARE} />
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'task-switch',
  level: 49,
  title: 'Task Switch',
  rule: 'Circle frame: tap the bigger number. Square: the smaller.',
  hint: 'Check the frame first. Round frame → tap the bigger number. Square frame → tap the smaller one. The rule can switch on any trial.',
  category: 'choice',
  inputs: ['tap'],
  rtBase: 700,
  accent: ROUND,
  burst: 'pixel',
  Component: TaskSwitch,
});

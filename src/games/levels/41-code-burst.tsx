/**
 * Level 41 — Code Burst. Digits flash one at a time. When the keypad lights up, type the
 * code back before the bar runs out. One wrong digit ends the run.
 */
import { Text, View } from 'react-native';
import { numeral } from '@/theme/tokens';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { DrainBar, Slab, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#3DFF8E';
const KEY = 190;
const PAD_TOP = 640;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''];
const keyAt = (i: number): Point => ({ x: STAGE_W / 2 + ((i % 3) - 1) * (KEY + 22), y: PAD_TOP + Math.floor(i / 3) * (KEY + 22) });

interface Code {
  id: number;
  digits: string[];
  showAt: number;
  step: number;
  inputAt: number;
  win: number;
  typed: number;
}

function CodeBurst({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ c: null as Code | null, nextAt: api.firstEventAt, id: 0, shown: -1 }));
  const full = Math.min(7, 4 + Math.round(api.d.complexity * 3));
  const step = 260 + 340 * api.d.pace;

  useTicker((t) => {
    const c = sim.c;
    if (!c && t >= sim.nextAt && api.isActive()) {
      // Four digits first, then the full length.
      const len = sim.id === 0 ? 4 : full;
      const digits = Array.from({ length: len }, () => String(api.rng.int(0, 9)));
      const showAt = t + 400;
      sim.c = { id: ++sim.id, digits, showAt, step, inputAt: showAt + len * step, win: api.window(380 + len * 260), typed: 0 };
      sim.shown = -1;
      api.sfx('cue', 0.7);
      rerender();
      return;
    }
    if (!c) return;
    const len = c.digits.length;
    const idx = t < c.showAt ? -1 : Math.min(len, Math.floor((t - c.showAt) / c.step));
    if (idx !== sim.shown) {
      sim.shown = idx;
      if (idx >= 0 && idx < len) api.play('g_code-burst_digit', 0.6);
      rerender();
    }
    if (t > c.inputAt + c.win + EXPIRY_GRACE_MS) api.fail(`Time's up. The code was ${c.digits.join('')}`, { x: STAGE_W / 2, y: 420 });
  });

  usePointer({
    down: (p) => {
      const c = sim.c;
      if (!c || p.t < c.inputAt) return;
      const i = KEYS.findIndex((k, j) => k !== '' && Math.abs(p.x - keyAt(j).x) < KEY / 2 + 8 && Math.abs(p.y - keyAt(j).y) < KEY / 2 + 8);
      if (i < 0) return;
      const at = keyAt(i);
      if (KEYS[i] !== c.digits[c.typed]) {
        api.fail(`Digit ${c.typed + 1} was ${c.digits[c.typed]}`, at);
        return;
      }
      if (p.t > c.inputAt + c.win) {
        api.fail('Out of time', at, Math.round(p.t - c.inputAt - c.win));
        return;
      }
      c.typed++;
      if (c.typed === c.digits.length) {
        sim.c = null;
        sim.nextAt = p.t + api.gap(900);
        api.callout('Access granted', 'good');
        api.success(undefined, at);
      } else {
        api.sfx('ok', 0.35, 1 + 0.06 * c.typed);
      }
      rerender();
    },
  });

  const c = sim.c;
  const len = c?.digits.length ?? full;
  const input = !!c && sim.shown >= len;
  return (
    <>
      {/* display */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 120, top: 260, width: STAGE_W - 240, height: 220, borderRadius: 30, backgroundColor: '#050A14', borderWidth: 10, borderColor: ACCENT, alignItems: 'center', justifyContent: 'center' }}>
        {c && !input && sim.shown >= 0 ? (
          <Sprite key={`${c.id}-${sim.shown}`} x={(STAGE_W - 240) / 2} y={110} size={200} t0={c.showAt + sim.shown * c.step} appear={60} fadeAt={c.showAt + (sim.shown + 1) * c.step - 60} fadeDur={50}>
            <Text style={{ ...numeral, fontSize: 150, color: '#F2FBFF' }}>{c.digits[sim.shown]}</Text>
          </Sprite>
        ) : null}
        {c && input ? <Text style={{ ...numeral, fontSize: 90, color: ACCENT, letterSpacing: 12 }}>{'•'.repeat(c.typed) + '_'.repeat(len - c.typed)}</Text> : null}
      </View>
      {c && input ? <DrainBar key={`d${c.id}`} x={STAGE_W / 2} y={520} width={600} t0={c.inputAt} dur={c.win} color={ACCENT} /> : null}
      {KEYS.map((k, i) =>
        k === '' ? null : (
          <Slab key={i} w={KEY} h={KEY + 10} r={34} color={input ? '#2FBF86' : '#1C5A54'} down={!input} style={{ position: 'absolute', left: keyAt(i).x - KEY / 2, top: keyAt(i).y - KEY / 2 }}>
            <Text style={{ ...numeral, fontSize: 80, color: input ? '#FFFFFF' : '#7FB8AC' }}>{k}</Text>
          </Slab>
        ),
      )}
      <StageText x={STAGE_W / 2} y={200} size={32} color="rgba(255,255,255,0.88)">{c ? (input ? 'Type the code' : 'Remember these') : ''}</StageText>
    </>
  );
}

export default defineGame({
  id: 'code-burst',
  level: 41,
  title: 'Code Burst',
  verb: 'Memorise',
  rule: 'Remember the digits. Type the code.',
  hint: 'They flash one at a time. Say them in your head.',
  category: 'memory',
  inputs: ['tap'],
  rtBase: 380,
  targetScale: 0.4,
  accent: ACCENT,
  tall: { area: [680, 170, 1390] },
  burst: 'pixel',
  extraSounds: ['g_code-burst_digit'],
  Component: CodeBurst,
});

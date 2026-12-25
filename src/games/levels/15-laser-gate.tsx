/**
 * Level 15 — Laser Gate. Hold to raise your shield. When the gate swings open (▲ appears),
 * RELEASE to dash through. Then hold again before the next laser sweep.
 * A gate that only twitches is a fake-out: stay shielded.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { DrainBar, Glyph, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FF3B5C';
const SHIELD = '#7CF7FF';
const CX = STAGE_W / 2;
const GATE_Y = 520;
const CORE_Y = 1080;
const DOOR_W = 230;
const DOOR_H = 420;

type Phase = 'arm' | 'hold' | 'open' | 'flicker';

/** One door leaf, hazard stripes on the edge where the two meet. */
function Panel({ flip }: { flip?: boolean }) {
  const edge = DOOR_W - 58;
  return (
    <Svg width={DOOR_W} height={DOOR_H} viewBox={`0 0 ${DOOR_W} ${DOOR_H}`} style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Rect width={DOOR_W} height={DOOR_H} rx={16} fill="#5E1A2C" />
      <Rect width={DOOR_W} height={DOOR_H - 16} rx={16} fill="#B9455B" />
      <Rect x={22} y={26} width={edge - 40} height={150} rx={18} fill="#93304A" />
      <Rect x={22} y={206} width={edge - 40} height={160} rx={18} fill="#93304A" />
      <Rect x={edge} y={0} width={58} height={DOOR_H - 16} fill="#FFC53D" />
      {[0, 1, 2, 3, 4].map((k) => (
        <Path key={k} d={`M${edge} ${30 + k * 80}L${DOOR_W} ${-10 + k * 80}V${30 + k * 80}L${edge} ${70 + k * 80}Z`} fill="#2B0E18" />
      ))}
      <Circle cx={46} cy={101} r={9} fill="#E7899A" />
      <Circle cx={46} cy={286} r={9} fill="#E7899A" />
    </Svg>
  );
}

function Doors({ openAt, flickAt, closedAt }: { openAt: number; flickAt: number; closedAt: number }) {
  const clock = useClock();
  const left = useAnimatedStyle(() => {
    const t = clock.value;
    let dx = 0;
    if (openAt >= 0 && t >= openAt && (closedAt < 0 || t < closedAt)) dx = Math.min(1, (t - openAt) / 90) * 170;
    else if (closedAt >= 0 && t >= closedAt) dx = Math.max(0, 1 - (t - closedAt) / 160) * 170;
    if (flickAt >= 0 && t >= flickAt && t < flickAt + 220) dx = Math.sin(((t - flickAt) / 220) * Math.PI) * 26;
    return { transform: [{ translateX: -dx }] };
  });
  const right = useAnimatedStyle(() => {
    const t = clock.value;
    let dx = 0;
    if (openAt >= 0 && t >= openAt && (closedAt < 0 || t < closedAt)) dx = Math.min(1, (t - openAt) / 90) * 170;
    else if (closedAt >= 0 && t >= closedAt) dx = Math.max(0, 1 - (t - closedAt) / 160) * 170;
    if (flickAt >= 0 && t >= flickAt && t < flickAt + 220) dx = Math.sin(((t - flickAt) / 220) * Math.PI) * 26;
    return { transform: [{ translateX: dx }] };
  });
  const door = { position: 'absolute' as const, top: GATE_Y - DOOR_H / 2, width: DOOR_W, height: DOOR_H };
  return (
    <>
      <Animated.View pointerEvents="none" style={[door, { left: CX - DOOR_W }, left]}>
        <Panel />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[door, { left: CX }, right]}>
        <Panel flip />
      </Animated.View>
    </>
  );
}

function Laser({ at }: { at: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const k = (clock.value - at) / 260;
    return { opacity: k < -1.6 ? 0 : k < 0 ? 0.25 + 0.2 * Math.sin(clock.value / 30) : k < 1 ? 1 - k : 0, transform: [{ scaleY: k < 0 ? 0.15 : 1 }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 40, top: CORE_Y - 160, width: STAGE_W - 80, height: 26, borderRadius: 13, backgroundColor: ACCENT }, st]} />;
}

/** Letting go this soon after pressing is a change of grip, not a guess. The gate never opens this early. */
const SETTLE_MS = 400;

function LaserGate({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({
    phase: 'arm' as Phase,
    holding: new Set<number>(),
    first: true,
    deadline: -1, // laser time while waiting to re-arm
    openAt: -1,
    closedAt: -1,
    flickAt: -1,
    win: 0,
    nextAt: 0,
    laserAt: -1,
    heldAt: 0,
    flicks: 0,
  }));
  const fakeRate = 0.2 + 0.4 * api.d.complexity;
  const rearm = Math.round(api.window(520));

  const startHoldPhase = (t: number) => {
    sim.phase = 'hold';
    sim.heldAt = t;
    sim.first = false;
    sim.deadline = -1;
    sim.nextAt = t + api.gap(1400) + 400;
    sim.flicks = 0;
  };

  useTicker((t) => {
    if (!api.isActive()) return;
    const holding = sim.holding.size > 0;
    if (sim.phase === 'arm') {
      if (holding) {
        startHoldPhase(t);
        api.sfx('cue', 0.4, 0.7);
        rerender();
      } else if (sim.deadline >= 0 && t > sim.deadline + EXPIRY_GRACE_MS) {
        sim.laserAt = sim.deadline;
        api.play('g_laser-gate_laser');
        api.fail('The laser swept before you shielded', { x: CX, y: CORE_Y });
      }
      return;
    }
    if (sim.phase === 'hold' && t >= sim.nextAt) {
      if (sim.flicks < 2 && api.rng.chance(fakeRate)) {
        sim.phase = 'flicker';
        sim.flickAt = t;
        sim.flicks++;
        api.sfx('cue', 0.35, 0.6);
      } else {
        sim.phase = 'open';
        sim.openAt = t;
        sim.closedAt = -1;
        sim.win = api.window();
        api.sfx('cue', 0.9, 1.25);
      }
      rerender();
      return;
    }
    if (sim.phase === 'flicker' && t >= sim.flickAt + 220) {
      sim.phase = 'hold';
      sim.nextAt = t + api.gap(900);
      rerender();
      return;
    }
    if (sim.phase === 'open' && t > sim.openAt + sim.win + EXPIRY_GRACE_MS) {
      api.fail('The gate closed before you let go', { x: CX, y: GATE_Y });
    }
  });

  usePointer({
    down: (p) => {
      sim.holding.add(p.id);
      rerender();
    },
    up: (p) => {
      if (!sim.holding.delete(p.id) || sim.holding.size > 0) return;
      if (sim.phase === 'hold' && p.t < sim.heldAt + SETTLE_MS) {
        // A finger that only brushed the glass, or shifts its grip: press again.
        sim.phase = 'arm';
        sim.first = sim.closedAt < 0;
        sim.deadline = sim.first ? -1 : p.t + rearm;
        sim.laserAt = sim.deadline;
        rerender();
        return;
      }
      if (sim.phase === 'hold' || sim.phase === 'flicker') {
        api.fail(sim.phase === 'flicker' ? 'That was a fake. The gate never opened' : 'Let go before the gate opened', { x: CX, y: GATE_Y });
        return;
      }
      if (sim.phase === 'open') {
        if (p.t > sim.openAt + sim.win) {
          api.fail('Let go a moment too late', { x: CX, y: GATE_Y }, Math.round(p.t - sim.openAt - sim.win));
          return;
        }
        api.success(p.t - sim.openAt, { x: CX, y: GATE_Y });
        sim.phase = 'arm';
        sim.closedAt = p.t + 260;
        sim.deadline = p.t + rearm;
        sim.laserAt = sim.deadline;
      }
      rerender();
    },
  });

  const holding = sim.holding.size > 0;
  const armWait = sim.phase === 'arm';
  return (
    <>
      <Doors key={`${sim.openAt}-${sim.flickAt}`} openAt={sim.openAt} flickAt={sim.flickAt} closedAt={sim.closedAt} />
      {sim.phase === 'open' ? (
        <>
          <View pointerEvents="none" style={{ position: 'absolute', left: CX - 90, top: GATE_Y - 90 }}>
            <Glyph shape="triangle" size={180} color="#3DFFA0" />
          </View>
          <DrainBar x={CX} y={GATE_Y + DOOR_H / 2 + 40} width={420} t0={sim.openAt} dur={sim.win} color="#3DFFA0" />
        </>
      ) : null}
      {sim.laserAt >= 0 ? <Laser key={sim.laserAt} at={sim.laserAt} /> : null}
      {/* the core and its shield */}
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 70, top: CORE_Y - 70, width: 140, height: 140 }}>
        <Glyph shape="circle" size={140} color="#FFC2CF" />
      </View>
      {holding ? <View pointerEvents="none" style={{ position: 'absolute', left: CX - 150, top: CORE_Y - 150, width: 300, height: 300, borderRadius: 150, borderWidth: 22, borderColor: SHIELD, backgroundColor: 'rgba(124,247,255,0.28)' }} /> : null}
      <StageText x={CX} y={CORE_Y + 210} size={40} color={armWait ? SHIELD : 'rgba(255,255,255,0.88)'}>
        {armWait ? (sim.first ? 'Press and hold' : 'Hold again, quick!') : sim.phase === 'open' ? 'Let go!' : 'Hold... wait for ▲'}
      </StageText>
      {armWait && sim.deadline >= 0 ? <DrainBar key={`arm${sim.deadline}`} x={CX} y={CORE_Y + 280} width={360} t0={sim.deadline - rearm} dur={rearm} color={ACCENT} /> : null}
    </>
  );
}

export default defineGame({
  id: 'laser-gate',
  level: 15,
  title: 'Laser Gate',
  verb: 'Hold',
  rule: 'Hold to shield. Let go when the gate opens.',
  hint: 'Then hold again before the laser sweeps back. A twitching door is a fake.',
  category: 'go-no-go',
  inputs: ['hold'],
  rtBase: 300,
  accent: ACCENT,
  tall: { area: [560, 310, 1330] },
  burst: 'spark',
  extraSounds: ['g_laser-gate_laser'],
  Component: LaserGate,
});

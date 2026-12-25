/**
 * One player per game who knows the rules and plays at human speed. The random player in
 * monkey.tsx cannot follow a path or keep a rhythm; these can, so every game's success path
 * is exercised to the end, and every reaction window is proven to be reachable.
 *
 * A bot sees the game's own state, but it may only act after a human delay (HUMAN below),
 * with a finger that moves at a human speed.
 */
import { getDifficulty, windowFor } from '@/engine/difficulty';
import { pathPoint } from '../kit/path';
import { angleDiff } from '../kit/geometry';

/**
 * Three people. Times run from the cue to the touch, in ms, screen and touch delay included
 * (sources in docs/RESEARCH-POLISH.md).
 *  - practised: knows every rule, never slips. Proves that each level can be done at all.
 *  - steady: a good player on a normal day. Shows how hard the later levels really are.
 *  - clumsy: slow, imprecise, easily fooled, and new to every rule. The first levels are for them.
 */
const PRACTISED = {
  /** One thing appears, touch it. */
  simple: 300,
  /** Is this the one to touch? */
  decide: 350,
  /** Which of several answers? */
  choose: 430,
  /** Look for it first. */
  search: 700,
  /** Between touches in a known sequence. */
  next: 210,
  /** Following a moving thing: how far behind the finger is. */
  lag: 70,
  /** Fastest comfortable finger, in stage units per ms (a full width in about a third of a second). */
  speed: 2.8,
  /** Each reaction differs from the last by up to this much, either way. */
  jitter: 0,
  /** Spread (one standard deviation) when the moment can be seen coming, as on a beat. */
  beat: 0,
  /** How late everything looks in those games: the phone shows it late and feels the touch late. */
  late: 0,
  /** How far off the mark a finger lands, in dp (one standard deviation, each way). */
  aim: 0,
  /** Share of touches that come at quite the wrong moment, or twice. */
  slip: 0,
  /** Share of "do not touch" signs that are touched anyway. */
  fooled: 0,
  /** Extra thinking time for the first go at a new rule. */
  puzzled: 0,
};
export type Skill = typeof PRACTISED;
export const SKILLS = {
  practised: PRACTISED,
  steady: { ...PRACTISED, simple: 310, decide: 355, choose: 430, jitter: 40, beat: 22, late: 15, aim: 4, slip: 0.01, fooled: 0.01, puzzled: 120, lag: 90 },
  clumsy: { ...PRACTISED, simple: 385, decide: 455, choose: 560, search: 950, next: 300, lag: 210, speed: 2, jitter: 65, beat: 45, late: 40, aim: 7, slip: 0.1, fooled: 0.1, puzzled: 600 },
} satisfies Record<string, Skill>;
/** Whoever is playing now. */
export const HUMAN: Skill = { ...PRACTISED };

export interface Bot {
  t: number;
  level: number;
  /** Extra stage height on a tall screen (api.extra). */
  extra: number;
  sim: any;
  /** Runs `fn` once per key, on the first frame at or after `time`. */
  at(key: string | number, time: number, fn: () => void): void;
  /** The same for a moment that can be seen coming, so it may also be early. */
  beat(key: string | number, time: number, fn: () => void): void;
  /** Something that must not be touched. Practised players never do; others sometimes. */
  tempt(key: string | number, time: number, fn: () => void): void;
  tap(x: number, y: number): void;
  swipe(from: { x: number; y: number }, dx: number, dy: number): void;
  /** Moves the held finger toward a point at human speed; puts it down first if needed. */
  hold(x: number, y: number, instant?: boolean): void;
  lift(): void;
  held: boolean;
}

type Play = (b: Bot) => void;

const turning = (st: number[], a0: number[], w: number[], t: number) => {
  let i = 0;
  while (i + 1 < st.length && t >= st[i + 1]!) i++;
  return a0[i]! + w[i]! * (t - st[i]!);
};
const follow = (b: Bot, touchAt: number) => {
  const { xs, ys, ts } = b.sim.path;
  if (b.sim.start < 0) b.at('touch', touchAt, () => b.hold(xs[0], ys[0], true));
  else {
    const [x, y] = pathPoint(xs, ys, ts, Math.max(0, b.t - b.sim.start - HUMAN.lag));
    b.hold(x, y);
  }
};
const compass = (b: Bot, dir8: number) => b.swipe(MID, Math.cos((dir8 * Math.PI) / 4) * 130, -Math.sin((dir8 * Math.PI) / 4) * 130);
const MID = { x: 450, y: 700 };

export const BOTS: Record<string, Play> = {
  'first-spark': (b) => {
    const s = b.sim.spark;
    if (s) b.at(s.id, s.t0 + HUMAN.simple, () => b.tap(s.x, s.y));
  },
  'mole-mash': (b) => {
    for (const c of b.sim.critters) {
      const hit = () => b.tap(300 * (c.hole % 3) + 150, 330 + b.extra * 0.25 + (300 + b.extra * 0.35) * Math.floor(c.hole / 3) - 80);
      if (c.kind === 'bomb') b.tempt(c.id, c.t0 + HUMAN.simple, hit);
      else if (c.hitAt === null) b.at(c.id, c.t0 + HUMAN.decide, hit);
    }
  },
  'green-light': (b) => {
    const s = b.sim.sig;
    if (s?.kind === 'go') b.at(s.id, s.t0 + HUMAN.decide, () => b.tap(MID.x, 640));
    else if (s) b.tempt(s.id, s.t0 + HUMAN.simple, () => b.tap(MID.x, 640));
  },
  'dot-trail': (b) => follow(b, 900),
  'light-chain': (b) => {
    const c = b.sim.chain;
    if (!c || c.doneAt >= 0) return b.lift();
    if (b.t < c.t0 + HUMAN.choose) return;
    const next = c.lamps.find((i: number) => !c.lit.has(i));
    b.hold(210 + 240 * (next % 3), 330 + b.extra * 0.1 + (240 + b.extra * 0.28) * Math.floor(next / 3));
  },
  'zero-stop': (b) => {
    const r = b.sim.round;
    if (r && r.stopped === undefined) b.beat(r.id, r.zeroAt, () => b.tap(MID.x, MID.y));
  },
  'pulse-sync': (b) => {
    const i = b.sim.idx;
    if (i >= 2 && b.sim.beats[i] !== undefined) b.beat(i, b.sim.beats[i], () => b.tap(MID.x, MID.y));
  },
  orbit: (b) => {
    // Press or let go toward the next star, changing its mind at most eight times a second.
    const g = b.sim.goals[0];
    // What the finger does now was decided a moment ago: a slow player swings a little too far each time.
    const plan = (b.sim.plan ??= [] as { at: number; out: boolean }[]);
    if (g) b.at(Math.floor(b.t / 125), 0, () => plan.push({ at: b.t + HUMAN.lag - 70, out: b.sim.r + b.sim.vr * HUMAN.lag < g.r }));
    while (plan.length && plan[0].at <= b.t) {
      if (plan.shift().out) b.hold(MID.x, 1100, true);
      else b.lift();
    }
  },
  'twin-taps': (b) => {
    const p = b.sim.pair;
    if (!p) return;
    b.at(`${p.id}a`, p.t0 + HUMAN.decide, () => b.tap(p.a.x, p.a.y));
    b.at(`${p.id}b`, p.t0 + HUMAN.decide + 60, () => b.tap(p.b.x, p.b.y));
  },
  'word-clash': (b) => {
    const r = b.sim.trial;
    if (r) b.at(r.id, r.t0 + HUMAN.choose, () => b.tap(450 + (r.options.indexOf(r.frame) - (r.options.length - 1) / 2) * 198, 1070));
  },
  'lane-dodge': (b) => {
    const w = b.sim.waves.find((x: any) => !x.passed);
    if (w?.blocked.includes(b.sim.lane)) b.at(w.id, w.t0 + HUMAN.choose, () => b.tap(150 + 300 * [0, 1, 2].find((l) => !w.blocked.includes(l))!, 1100));
  },
  'odd-one-out': (b) => {
    const r = b.sim.round;
    if (!r) return;
    const c = 760 / r.n;
    b.at(r.id, r.t0 + 350 + r.n * r.n * 22, () => b.tap(70 + c * ((r.odd % r.n) + 0.5), 260 + c * (Math.floor(r.odd / r.n) + 0.5)));
  },
  'sound-snap': (b) => {
    const e = b.sim.ev;
    if (e?.kind === 'snap') b.at(e.id, e.t0 + HUMAN.decide, () => b.tap(MID.x, MID.y));
    else if (e) b.tempt(e.id, e.t0 + HUMAN.simple, () => b.tap(MID.x, MID.y));
  },
  'mirror-tap': (b) => {
    const s = b.sim.spark;
    if (s) b.at(s.id, s.t0 + HUMAN.choose, () => (s.axis === 'v' ? b.tap(900 - s.x, s.y) : b.tap(s.x, 1430 + b.extra - s.y)));
  },
  'laser-gate': (b) => {
    const s = b.sim;
    if (s.phase === 'arm' && !b.held) b.at(`d${s.openAt}`, s.closedAt < 0 ? 500 : s.closedAt + 60, () => b.hold(450, 1080, true));
    if (s.phase === 'open') b.at(`u${s.openAt}`, s.openAt + HUMAN.decide, () => b.lift());
  },
  'peripheral-ping': (b) => {
    const p = b.sim.ping;
    if (p?.valid) b.at(p.id, p.t0 + HUMAN.decide, () => b.tap(p.x, p.y));
    else if (p) b.tempt(p.id, p.t0 + HUMAN.simple, () => b.tap(p.x, p.y));
  },
  'number-rush': (b) => {
    const c = b.sim.c;
    if (!c) return;
    const order = [...c.bubbles].sort((x: any, y: any) => x.n - y.n);
    const i = order.findIndex((x: any) => !x.done);
    b.at(`${c.id}.${i}`, c.t0 + HUMAN.search - 200 + i * 230, () => {
      const k = Math.min(1, (b.t - c.t0) / c.win) ** 2 * 0.22;
      const cx = c.bubbles.reduce((a: number, q: any) => a + q.x, 0) / order.length;
      const cy = c.bubbles.reduce((a: number, q: any) => a + q.y, 0) / order.length;
      const q = order[i];
      b.tap(q.x + (cx - q.x) * k, q.y + (cy - q.y) * k);
    });
  },
  'ghost-tracking': (b) => {
    const r = b.sim.r;
    if (!r) return;
    const p = r.paths[r.target];
    b.at(r.id, r.stopAt + HUMAN.simple, () => b.tap(p.xs.at(-1), p.ys.at(-1)));
  },
  'lights-out': (b) => {
    const s = b.sim.seq;
    if (s && !s.abort) b.at(s.id, s.outAt + HUMAN.decide, () => b.tap(MID.x, MID.y));
  },
  'gravity-flip': (b) => {
    const s = b.sim.spikes.find((x: any) => !x.passed);
    if (s && s.side === b.sim.side) b.at(s.id, s.t0 + HUMAN.decide, () => b.tap(MID.x, MID.y));
  },
  'echo-rhythm': (b) => {
    const p = b.sim.p;
    if (!p) return;
    const i = p.taps.length;
    b.beat(`${p.id}.${i}`, i === 0 ? p.turnAt + 400 : p.taps[0] + p.offsets[i], () => b.tap(MID.x, MID.y));
  },
  'wire-defuse': (b) => {
    const m = b.sim.b;
    if (m && m.cut < 0) b.at(m.id, m.t0 + HUMAN.choose, () => b.swipe({ x: 500, y: 510 + m.target * 150 }, 0, 100));
  },
  'magnet-core': (b) => {
    for (const o of b.sim.orbs) {
      if (!o.spiky || o.doneAt !== null) continue;
      b.at(o.id, o.t0 + HUMAN.decide, () => {
        const k = (b.t - o.t0) / o.dur;
        b.tap(o.from.x + (450 - o.from.x) * k, o.from.y + (720 - o.from.y) * k);
      });
    }
  },
  'shape-shift': (b) => {
    const s = b.sim.steps.at(-1);
    if (s?.target) b.at(s.at, s.at + HUMAN.decide, () => b.tap(450, 760));
  },
  'sand-tower': (b) => {
    const s = b.sim.swing;
    if (!s) return;
    // From its end the block reaches the top after this long. Too soon to judge? Take the next pass.
    const first = Math.abs(b.sim.top - (s.from === 0 ? 190 : 710)) / b.sim.v;
    const back = (2 * 520) / b.sim.v - first;
    b.beat(s.id, s.t0 + (first >= HUMAN.decide ? first : back), () => b.tap(MID.x, MID.y));
  },
  'orb-catcher': (b) => {
    if (HUMAN.aim) {
      // Anyone but the planner looks at what lands next: get under a glowing orb, step away from a spiked one.
      const fallMs = windowFor(380, b.level) + 420;
      const next = b.sim.drops.filter((d: any) => !d.done && b.t - d.t0 > HUMAN.simple && b.t < d.t0 + fallMs + 60).sort((p: any, q: any) => p.t0 - q.t0);
      const good = next.find((d: any) => !d.bad);
      const bad = next.find((d: any) => d.bad && (!good || d.t0 < good.t0));
      let x = good ? good.x : b.sim.x;
      if (bad && Math.abs(x - bad.x) < 170) x = bad.x + (x >= bad.x ? 170 : -170);
      return b.hold(Math.max(130, Math.min(770, x)), 1200);
    }
    // Plan a second ahead: be under every glowing orb as it lands and clear of every spiked one,
    // moving as little as possible. If no plan exists, the game asked for something impossible.
    const fall = windowFor(380, b.level) + 420;
    const live = b.sim.drops.filter((d: any) => !d.done && b.t - d.t0 > 200).map((d: any) => ({ x: d.x, bad: d.bad, at: d.t0 + fall - b.t }));
    const STEP = 40;
    const ok = (x: number, ms: number) =>
      live.every((d: any) => (d.bad ? ms < d.at - STEP || ms > d.at + 60 + STEP || Math.abs(d.x - x) > 142 : (Math.abs(ms - d.at) > STEP / 2 && (ms > STEP || d.at > STEP)) || Math.abs(d.x - x) < 100));
    const xs = Array.from({ length: 34 }, (_, i) => 120 + i * 20);
    let cost = xs.map(() => 0);
    for (let k = 25; k >= 1; k--) {
      const later = cost;
      cost = xs.map((x, i) => {
        if (!ok(x, k * STEP)) return Infinity;
        let best = Infinity;
        for (let j = Math.max(0, i - 4); j <= Math.min(33, i + 4); j++) best = Math.min(best, later[j]! + Math.abs(i - j));
        return best;
      });
    }
    let to = b.sim.x;
    let best = Infinity;
    xs.forEach((x, i) => {
      const d = Math.abs(x - b.sim.x);
      if (d <= 90 && cost[i]! + d / 20 < best) {
        best = cost[i]! + d / 20;
        to = x;
      }
    });
    b.hold(to, 1200);
  },
  'clean-cut': (b) => {
    // One finger: a stroke takes four frames, so the next one starts after it.
    const { fly, floor } = b.sim;
    for (const p of b.sim.pieces) {
      if (p.bad || p.gone) continue;
      const y = (t: number) => floor - p.rise * 4 * ((t - p.t0) / fly) * (1 - (t - p.t0) / fly);
      const when = Math.max(p.t0 + HUMAN.choose, (b.sim.lastCut ?? 0) + HUMAN.next);
      if (b.t < when || y(b.t) > floor - 200) continue;
      b.at(p.id, 0, () => {
        b.sim.lastCut = b.t;
        // Aim where it will be when the finger gets there.
        b.swipe({ x: p.x + p.vx * (b.t - p.t0) - 95, y: y(b.t + 32) }, 190, 0);
      });
      return;
    }
  },
  'pattern-flash': (b) => {
    const r = b.sim.r;
    if (!r) return;
    const c = 720 / r.n;
    const i = r.found.length;
    const cell = r.cells[i];
    // Three cells are easy to keep in mind. After that memory slips now and then.
    if (i >= 3) b.tempt(`${r.id}?${i}`, r.hideAt + HUMAN.simple + i * HUMAN.next - 40, () => b.tap(90 + c * ((((cell + 1) % r.n) + 0.5)), 330 + c * (Math.floor(cell / r.n) + 0.5)));
    b.at(`${r.id}.${i}`, r.hideAt + HUMAN.simple + i * HUMAN.next, () => b.tap(90 + c * ((cell % r.n) + 0.5), 330 + c * (Math.floor(cell / r.n) + 0.5)));
  },
  'gap-hop': (b) => {
    const r = b.sim.ring;
    if (!r || b.t < r.t0 + HUMAN.search) return;
    const off = angleDiff(turning(r.st, r.a0, r.w, b.t - r.t0), -Math.PI / 2);
    if (Math.abs(off) < r.gap * 0.22 || b.sim.seenGap === r.id) {
      b.sim.seenGap = r.id; // from here on it is a matter of the hand
      b.beat(r.id, b.t, () => b.tap(MID.x, MID.y));
    }
  },
  'zeniths-trial': (b) => {
    const r = b.sim.tr;
    if (!r || r.kind === 'moon') return;
    const left = (r.side === 'L') !== (r.kind === 'hollow');
    b.at(r.id, r.t0 + HUMAN.choose, () => b.tap(left ? 150 : 750, 830));
  },
  'dual-lanes': (b) => {
    for (const h of [0, 1]) {
      const w = b.sim.waves.find((x: any) => !x.passed && x.half === h);
      if (w && b.sim.lane[h] === w.lane) b.at(w.id, w.t0 + HUMAN.choose, () => b.tap(h ? 675 : 225, 1100));
    }
  },
  'clock-stop': (b) => {
    if (b.sim.markAt > 0) b.beat(b.sim.id, b.sim.markAt, () => b.tap(MID.x, MID.y));
  },
  'quick-count': (b) => {
    const r = b.sim.r;
    if (r) b.at(r.id, r.hideAt + HUMAN.choose, () => b.tap(450 + (r.options.indexOf(r.dots.length) - (r.options.length - 1) / 2) * 184, 1080));
  },
  'blackout-arrival': (b) => {
    const s = b.sim.s;
    if (s && s.tappedAt === null) b.beat(s.id, s.arriveAt, () => b.tap(MID.x, MID.y));
  },
  'hold-rings': (b) => {
    const r = b.sim.ring;
    if (!r) return;
    if (r.pressAt === null) b.at(`d${r.id}`, r.t0 + HUMAN.simple, () => b.hold(r.x, r.y, true));
    else b.beat(`u${r.id}`, r.pressAt + r.fill, () => b.lift());
  },
  'swipe-storm': (b) => {
    const r = b.sim.tr;
    if (r) b.at(r.id, r.t0 + HUMAN.choose, () => compass(b, r.hollow ? r.dir8 + 4 : r.dir8));
  },
  'liar-lights': (b) => {
    const s = b.sim.s;
    if (s && (s.word === 'NOW') !== s.flipped) b.at(s.id, s.t0 + 260 - 120 * getDifficulty(b.level).complexity + HUMAN.decide, () => b.tap(450, 660));
  },
  'bounce-keeper': (b) => {
    const { l, g } = b.sim;
    const fall = b.t - l.t0 - l.up;
    if (fall > 0 && l.apex + 0.5 * g * fall * fall >= 1030) b.at(l.t0, 0, () => b.tap(MID.x, 1050));
  },
  'tunnel-weave': (b) => {
    const s = b.sim;
    const v = 0.3 * getDifficulty(b.level).speed;
    if (s.start < 0) b.at('touch', 900, () => b.hold(450, 1120, true));
    else b.hold(s.tunnel.center(Math.max(0, b.t - s.start - 20) * v), 1120);
  },
  'star-compass': (b) => {
    const r = b.sim.tr;
    if (r) b.at(r.id, r.t0 + HUMAN.choose, () => compass(b, r.dir8));
  },
  'code-burst': (b) => {
    const c = b.sim.c;
    if (!c) return;
    const k = Number(c.digits[c.typed]);
    const cell = k === 0 ? 10 : k - 1;
    b.at(`${c.id}.${c.typed}`, c.inputAt + HUMAN.choose + c.typed * 240, () => b.tap(450 + ((cell % 3) - 1) * 212, 640 + Math.floor(cell / 3) * 212));
  },
  'change-spot': (b) => {
    const r = b.sim.r;
    if (r) b.at(r.id, r.findAt + HUMAN.search, () => b.tap(r.items[r.changed].x, r.items[r.changed].y));
  },
  'meteor-shield': (b) => {
    const m = b.sim.ms.filter((x: any) => x.blocked === null && b.t > x.t0 + 200).sort((x: any, y: any) => x.hitAt - y.hitAt)[0];
    if (m) b.hold(450 + Math.cos(m.a) * 260, 720 + Math.sin(m.a) * 260);
  },
  'beat-lanes': (b) => {
    for (const n of b.sim.notes) if (!n.hit) b.beat(n.id, n.at, () => b.tap(225 * n.lane + 112, 1120));
  },
  'split-focus': (b) => {
    const s = b.sim.sig;
    const k = b.sim.spark;
    if (s?.go) b.at(s.id, s.t0 + HUMAN.choose, () => b.tap(225, 700));
    if (k) b.at(k.id, k.t0 + HUMAN.choose, () => b.tap(k.x, k.y));
  },
  'hot-swarm': (b) => {
    for (const d of b.sim.dots) {
      if (d.kind !== 'hot') continue;
      b.at(d.since, d.since + HUMAN.decide, () => {
        const [x, y] = pathPoint(d.path.xs, d.path.ys, d.path.ts, b.t);
        b.tap(x, y);
      });
    }
  },
  'photo-finish': (b) => {
    // Speed has to be seen before it can be judged: longer than a plain choice.
    const r = b.sim.r;
    if (r && r.picked === null) b.at(r.id, r.t0 + HUMAN.choose + 130, () => b.tap([170, 450, 730][r.first]!, 800));
  },
  'pitch-sort': (b) => {
    const n = b.sim.tone;
    if (n) b.at(n.id, n.t0 + HUMAN.choose, () => b.tap(450, n.high ? 350 : 1050 + b.extra));
  },
  'task-switch': (b) => {
    const r = b.sim.tr;
    if (r) b.at(r.id, r.t0 + HUMAN.search, () => b.tap((r.nums[0] > r.nums[1]) === r.round ? 300 : 600, 700));
  },
  'final-pulse': (b) => {
    const r = b.sim.tr;
    if (!r || r.nogo) return;
    const wait = r.kind === 'arrow' ? HUMAN.choose : r.kind === 'gonogo' ? HUMAN.decide : HUMAN.simple;
    b.at(r.id, r.t0 + wait, () => (r.kind === 'spark' ? b.tap(r.pos.x, r.pos.y) : r.kind === 'arrow' ? b.tap(r.dir === 'L' ? 225 : 675, 720) : b.tap(450, 720)));
  },
};

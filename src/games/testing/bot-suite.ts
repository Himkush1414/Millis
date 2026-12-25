import { setStrictWorkletCaptures } from '@/dev/flags';
import { GAMES } from '../registry';
import { playWithBot } from './bot-player';
import { BOTS } from './bots';

/** Three different runs per game, all of which a practised human must be able to clear. */
const SEEDS = [11, 222, 3333].slice(0, Number(process.env.BOT_RUNS ?? 1));

/** Registers the tests for levels from..to. Split over several files so they can run side by side. */
export function botSuite(from: number, to: number) {
describe(`human-speed players, levels ${from}-${to}`, () => {
  beforeAll(() => {
    jest.useFakeTimers();
    setStrictWorkletCaptures(false); // covered by strict-captures.test.tsx; off here for speed
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it('has a player for every game', () => {
    expect(Object.keys(BOTS).sort()).toEqual(GAMES.map((g) => g.id).sort());
  });

  // On a tall phone these games use up to 420 more units of height: longer reaches, other places.
  const spreads = GAMES.slice(from - 1, to).filter((g) => 'spread' in g.tall);
  it.each(spreads.map((g) => [g.level, g.title] as const))('level %i %s can be cleared on the tallest screen', (level) => {
    const run = playWithBot(level, 77, 420);
    expect(run.reason).toBeUndefined();
    expect(run.cleared).toBe(true);
    expect(run.margin ?? 1).toBeGreaterThan(0.1);
  });

  // A forgiven mistake restarts the game's own state but keeps the hits. None may be left stuck by it.
  it.each(GAMES.slice(from - 1, to).map((g) => [g.level, g.title] as const))('level %i %s goes on after a forgiven mistake', (level) => {
    const run = playWithBot(level, 5, 0, 'practised', 2);
    expect(run.slips).toEqual(['A mistake on purpose']);
    expect(run.reason).toBeUndefined();
    expect(run.hits).toBe(run.target);
  });

  it.each(GAMES.slice(from - 1, to).map((g) => [g.level, g.title] as const))('level %i %s can be cleared at human speed', (level) => {
    const runs = SEEDS.map((seed) => playWithBot(level, seed));
    if (process.env.BOT_REPORT) process.stdout.write(`BOT ${JSON.stringify({ level, runs })}\n`);
    expect(runs.filter((r) => !r.cleared)).toEqual([]);
    // and never by a whisker: every timed hit leaves at least a tenth of the reaction to spare
    for (const r of runs) expect(r.margin ?? 1).toBeGreaterThan(0.1);
    // Pacing: something to do within five seconds, no long waits, and past level 20 a level that is
    // neither over at once nor a chore. The finale (50) has six acts and may take longer.
    for (const r of runs) {
      expect(r.first).toBeLessThanOrEqual(5);
      expect(r.wait).toBeLessThanOrEqual(8);
      if (level > 20) expect(r.seconds).toBeGreaterThanOrEqual(10);
      expect(r.seconds).toBeLessThanOrEqual(level === 50 ? 60 : 45);
    }
    // Reanimated's guide: at most 100 animated components on a low-end Android phone
    for (const r of runs) {
      expect(r.animated).toBeGreaterThan(0); // a count of nothing would prove nothing
      expect(r.animated).toBeLessThanOrEqual(100);
    }
  });
});
}

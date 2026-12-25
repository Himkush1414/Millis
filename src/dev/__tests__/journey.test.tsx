/**
 * The whole journey through the real play screen: every level from 1 to 50 with everything in
 * between, then what happens on a miss, a revive, the back button and leaving the app.
 */
import { AppState, BackHandler } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Play from '@/app/play';
import { sparesFor, targetFor } from '@/engine/difficulty';
import { defaultSave, parseSave, SAVE_KEY } from '@/engine/save';
import { GameHost, SLIP_MS } from '@/games/kit/GameHost';
import { GAMES } from '@/games/registry';
import { flushSave, getSave, updateSave, loadSave } from '@/store/store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockNav = { params: {} as Record<string, string>, went: [] as string[] };
jest.mock('expo-router', () => ({
  router: { push: () => undefined, replace: (p: string) => mockNav.went.push(p), back: () => undefined, canGoBack: () => false },
  useLocalSearchParams: () => mockNav.params,
}));

const metrics = { frame: { x: 0, y: 0, width: 412, height: 915 }, insets: { top: 24, bottom: 16, left: 0, right: 0 } };
let tree: ReactTestRenderer;
let onApp: ((s: string) => void) | undefined;
let onBack: (() => boolean) | undefined;

const wait = (ms: number) => {
  for (let left = ms; left > 0; left -= 250) act(() => { jest.advanceTimersByTime(Math.min(250, left)); });
};
const host = () => tree.root.findByType((GameHost as unknown as { type: typeof GameHost }).type).props as React.ComponentProps<typeof GameHost>;
const words = () => {
  const out: string[] = [];
  const walk = (n: unknown): void => {
    if (typeof n === 'string') out.push(n);
    else if (Array.isArray(n)) n.forEach(walk);
    else if (n && typeof n === 'object') walk((n as { children?: unknown }).children);
  };
  walk(tree.toJSON());
  return out.join('').replace(/\s+/g, ' ');
};
const press = (label: string | RegExp) => {
  const found = tree.root.findAll((n) => typeof n.props.onPress === 'function' && (typeof label === 'string' ? n.props.label === label : label.test(String(n.props.label ?? n.props.accessibilityLabel ?? ''))));
  if (!found.length) throw new Error(`No button "${label}" in: ${words().slice(0, 300)}`);
  act(() => { (found[0]!.props as { onPress: () => void }).onPress(); });
};
/** Lets every card, countdown and film pass by itself; presses the button of those that wait for one. */
const untilPlay = (level: number) => {
  for (let i = 0; i < 160; i++) {
    if (host().running && host().level === level) return;
    wait(250);
    const next = tree.root.findAll((n) => typeof n.props.onPress === 'function' && /^(I'm ready|Continue|Next|Keep going|Go (on|beyond)|Onward|Enter|Ready)/i.test(String(n.props.label ?? '')));
    if (i % 12 === 11 && next.length) act(() => { (next[0]!.props as { onPress: () => void }).onPress(); });
  }
  throw new Error(`Level ${level} never started. On screen: ${words().slice(0, 400)}`);
};
const win = () => { const h = host(); act(() => { for (let i = h.progressStart; i < h.target; i++) h.onSuccess(240, undefined as never); }); };
const open = (params: Record<string, string>, reached: number, keys = 0) => {
  updateSave(() => { const s = defaultSave(); return { ...s, progress: { ...s.progress, highestReached: reached, highestCleared: reached - 1, keys } }; });
  mockNav.params = params;
  mockNav.went = [];
  act(() => { tree = create(<SafeAreaProvider initialMetrics={metrics}><Play /></SafeAreaProvider>); });
};

describe('the journey', () => {
  beforeAll(async () => {
    await loadSave();
    jest.useFakeTimers();
  });
  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, fn: (s: string) => void) => { onApp = fn; return { remove: () => undefined }; }) as never);
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, fn: () => boolean) => { onBack = fn; return { remove: () => undefined }; }) as never);
  });
  afterEach(() => act(() => tree.unmount()));
  afterAll(() => jest.useRealTimers());

  it('runs from level 1 to the end, each level with its own number, rule, target and hearts', async () => {
    open({ start: '1', first: '1' }, 1);
    for (let level = 1; level <= 50; level++) {
      untilPlay(level);
      const game = GAMES[level - 1]!;
      const h = host();
      expect([h.def.id, h.target, h.progressStart, h.spares]).toEqual([game.id, targetFor(level, game.targetScale), 0, sparesFor(level)]);
      const seen = words();
      expect(seen).toContain(game.title);
      expect(seen).toContain(game.rule);
      win();
      expect(getSave().progress.highestCleared).toBe(level);
      if (level < 50) expect(getSave().progress.highestReached).toBe(level + 1);
    }
    expect(getSave().progress.titles).toEqual(expect.arrayContaining(['millis-legend', 'one-human-limit']));
    expect(getSave().progress.keys).toBeGreaterThan(3);
    // What was written to the phone reads back the same.
    await act(async () => { await flushSave(); });
    expect(parseSave(await AsyncStorage.getItem(SAVE_KEY)).progress).toEqual(getSave().progress);
  }, 60000); // four seconds alone, more on a busy computer

  it.each([[4, 4], [7, 7], [8, 5], [33, 30], [50, 50]])('a miss on level %i: try again starts at level %i', (level, back) => {
    open({ start: String(level) }, level);
    untilPlay(level);
    act(() => host().onFail('Too slow'));
    wait(1000);
    expect(words()).toContain('Too slow');
    const hint = GAMES[level - 1]!.hint;
    expect(words()).not.toContain(hint);
    press('Try again');
    untilPlay(back);
    expect(host().progressStart).toBe(0);
    if (back !== level) return;
    act(() => host().onFail('Too slow'));
    wait(1000);
    expect(words()).toContain(hint); // the second miss brings a tip
  });

  it('a key carries on from the same hit, once', () => {
    open({ start: '10' }, 10, 2);
    untilPlay(10);
    act(() => { host().onSuccess(200, undefined as never); host().onSuccess(200, undefined as never); });
    act(() => host().onFail('Too slow'));
    wait(1000);
    const keys = getSave().progress.keys;
    press('Carry on');
    untilPlay(10);
    expect(host().progressStart).toBe(2);
    expect(getSave().progress.keys).toBe(keys - 1);
    act(() => host().onFail('Too slow'));
    wait(1000);
    expect(() => press('Carry on')).toThrow('No button');
  });

  it('leaving the app or pressing back pauses; coming back counts down and keeps the hits', () => {
    open({ start: '3' }, 3);
    untilPlay(3);
    act(() => { host().onSuccess(200, undefined as never); });
    act(() => onApp!('background'));
    expect(host().running).toBe(false);
    wait(60000);
    expect(host().running).toBe(false);
    act(() => { onBack!(); }); // back on the pause card goes on
    untilPlay(3);
    expect(words()).toContain(`1/${host().target}`);
    act(() => { onBack!(); });
    expect(host().running).toBe(false);
    expect(mockNav.went).toEqual([]);
  });

  it('a second chance says what went wrong, and the note never comes back after a pause', () => {
    open({ start: '2' }, 2);
    untilPlay(2);
    act(() => host().onSlip!('Mines stay put'));
    expect(words()).toContain('Mines stay put');
    act(() => onApp!('background'));
    act(() => { onBack!(); });
    untilPlay(2);
    expect(words()).not.toContain('Mines stay put');
    act(() => host().onSlip!('Once more'));
    expect(words()).toContain('Once more');
    wait(SLIP_MS + 1000);
    expect(words()).not.toContain('Once more');
  });

  it('a countdown or a card stops too when the app goes away', () => {
    open({ start: '1', first: '1' }, 1);
    act(() => onApp!('background'));
    wait(20000);
    expect(host().running).toBe(false);
    act(() => { onBack!(); });
    untilPlay(1);
    win();
    wait(3000); // the break card
    act(() => onApp!('background'));
    wait(60000);
    expect(host().level).toBe(1);
    act(() => { onBack!(); });
    untilPlay(2);
  });
});

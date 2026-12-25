/**
 * Renders every screen and every play-screen moment with the worklet guard on, so a bad capture
 * anywhere throws here. Also checks that no layout animation shares a view with an animated style.
 */
import type { ReactElement } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CastScreen from '@/app/cast';
import Splash from '@/app/index';
import HowToPlay from '@/app/how';
import LevelMap from '@/app/map';
import Menu from '@/app/menu';
import Play from '@/app/play';
import Privacy from '@/app/privacy';
import SettingsScreen from '@/app/settings';
import Shop from '@/app/shop';
import Stats from '@/app/stats';
import Warning from '@/app/warning';
import { setStrictWorkletCaptures } from '@/dev/flags';
import { TIERS, tierFor } from '@/engine/tiers';
import { GAMES } from '@/games/registry';
import { Hud } from '@/play/Hud';
import { BeyondHumanCinematic, Breather, FailPanel, Milestone, TierStinger, UltimateCinematic, type Talk } from '@/play/Moments';
import { ClearBanner, Countdown, IntroCard, NextFlash, PauseMenu, Toasts, VerbPop } from '@/play/Overlays';
import { tierThemes } from '@/theme/tokens';
import { Dialog } from '@/ui/Dialog';

jest.mock('expo-router', () => ({
  router: { push: () => undefined, replace: () => undefined, back: () => undefined, canGoBack: () => false },
  useLocalSearchParams: () => ({}),
  Redirect: () => null,
}));

const def = GAMES[0]!;
const theme = tierThemes.warmup;
const tier = tierFor(1);
const talk: Talk = { speaker: 'milli', text: 'Hello.', expression: 'cheer' };
const no = () => undefined;

const VIEWS: Record<string, () => ReactElement> = {
  'splash screen': () => <Splash />,
  'warning screen': () => <Warning />,
  'menu screen': () => <Menu />,
  'map screen': () => <LevelMap />,
  'play screen': () => <Play />,
  'cast screen': () => <CastScreen />,
  'shop screen': () => <Shop />,
  'stats screen': () => <Stats />,
  'settings screen': () => <SettingsScreen />,
  'how to play screen': () => <HowToPlay />,
  'privacy screen': () => <Privacy />,
  hud: () => <Hud level={7} theme={theme} def={def} progress={3} target={9} streak={12} onPause={no} height={96} />,
  intro: () => <IntroCard level={1} def={def} tier={tier} theme={theme} onReady={no} needsSoundWarning />,
  countdown: () => <Countdown onDone={no} label="Go" rule="Rule" />,
  verb: () => <VerbPop verb="Tap" />,
  clear: () => <ClearBanner level={4} theme={theme} avgMs={231} bestMs={201} showComparison />,
  'next game': () => <NextFlash level={2} def={def} theme={theme} reduceFlashing={false} onDone={no} />,
  toast: () => <Toasts items={[{ id: 1, icon: 'key', text: 'A key', color: '#FFFFFF' }]} hold={false} onDone={no} />,
  pause: () => <PauseMenu theme={theme} level={3} title="Game" rule="Tap it." progress={2} target={8} onResume={no} onQuit={no} quitNote="Note" />,
  breather: () => <Breather cleared={5} next={6} nextDef={def} tier={tier} nextTier={tier} theme={theme} talk={talk} avgMs={240} showComparison milestone reduceMotion={false} onReady={no} />,
  milestone: () => <Milestone level={25} theme={theme} talk={talk} major checkpoint reduceMotion={false} onDone={no} />,
  fail: () => <FailPanel level={4} def={def} reason="Missed" lateByMs={12} avgMs={250} progress={4} target={7} keys={2} canRevive retryLevel={1} talk={talk} onRevive={no} onRetry={no} onMenu={no} />,
  'level 30 ending': () => <BeyondHumanCinematic reduceMotion={false} bestMs={180} onDone={no} />,
  'level 50 ending': () => <UltimateCinematic reduceMotion={false} stats={{ bestMs: 180, reactions: 900, runs: 40 }} onDone={no} />,
  dialog: () => <Dialog visible title="Sure?" body="Body" keep="Keep" act="Do it" onKeep={no} onAct={no} />,
  ...Object.fromEntries(TIERS.map((t) => [`tier ${t.id}`, () => <TierStinger tier={t} talk={talk} reduceFlashing={false} onDone={no} />])),
};

const metrics = { frame: { x: 0, y: 0, width: 412, height: 915 }, insets: { top: 24, bottom: 16, left: 0, right: 0 } };

describe('every screen and moment', () => {
  beforeAll(() => {
    setStrictWorkletCaptures(true);
    jest.useFakeTimers();
  });
  afterAll(() => jest.useRealTimers());

  it.each(Object.keys(VIEWS))('%s renders with clean worklets and layout animations', (name) => {
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<SafeAreaProvider initialMetrics={metrics}>{VIEWS[name]!()}</SafeAreaProvider>);
    });
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    const shared = tree.root.findAll((n) => {
      const p = n.props as { entering?: unknown; exiting?: unknown; layout?: unknown; style?: unknown };
      if (typeof n.type !== 'string' || !(p.entering || p.exiting || p.layout)) return false;
      return [p.style].flat(9).some((s) => !!s && typeof s === 'object' && ('__animated' in s || 'opacity' in s));
    });
    expect(shared).toHaveLength(0);
    expect(tree.toJSON()).not.toBeNull();
    act(() => tree.unmount());
  });
});

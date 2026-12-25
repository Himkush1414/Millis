import { Audio, inTune, nextShade, SHADES } from '..';
import { backend } from '../engine';

interface FakePlayer { shouldCorrectPitch: boolean; playing: boolean; log: string[] }
const mockMade: FakePlayer[] = [];
jest.mock('expo-audio', () => ({
  setAudioModeAsync: async () => undefined,
  createAudioPlayer: () => {
    const p = {
      shouldCorrectPitch: true, playing: false, volume: 1, log: [] as string[],
      play() { p.playing = true; p.log.push('play'); },
      pause() { p.playing = false; p.log.push('pause'); },
      seekTo: async () => { p.log.push('rewind'); },
      setPlaybackRate(r: number) { p.log.push(`rate ${r}`); },
      remove() {},
    };
    mockMade.push(p);
    return p;
  },
}));

describe('native sound engine', () => {
  it('lets a faster rate raise the note (Android and iOS keep the pitch by default)', () => {
    backend.play('ui_tap', 1, 1.5);
    expect(mockMade.length).toBeGreaterThan(0);
    expect(mockMade.every((p) => p.shouldCorrectPitch === false)).toBe(true);
    expect(mockMade[0]?.log).toEqual(['rate 1.5', 'play']);
  });

  it('has the next player rewound before it is needed', () => {
    mockMade.length = 0;
    let now = 1000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const next = () => {
      now += 400;
      backend.play('ui_error', 1);
    };
    next();
    const [a, b] = mockMade as [FakePlayer, FakePlayer];
    a.playing = false; // it finished
    next();
    expect(b.log).toEqual(['play']);
    expect(a.log).toEqual(['play', 'pause', 'rewind']);
    a.log.length = 0;
    b.playing = false;
    next();
    expect(a.log).toEqual(['play']); // no seek in the way
  });

  it('never touches a sound that has only just started', () => {
    mockMade.length = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => 5000);
    backend.play('near_miss', 1);
    const [a] = mockMade as [FakePlayer];
    a.playing = false; // started, but the phone has not said so yet
    backend.play('near_miss', 1);
    expect(a.log).toEqual(['play']);
  });

  it('stays silent, and makes no player, at zero volume', () => {
    mockMade.length = 0;
    backend.play('revive', 0);
    expect(mockMade).toHaveLength(0);
  });
});

it('snaps bent sounds to the nearest semitone', () => {
  expect(inTune(1)).toBe(1);
  expect(inTune(1.3)).toBeCloseTo(2 ** (5 / 12));
  expect(inTune(0.75)).toBeCloseTo(2 ** (-5 / 12));
});

describe('sounds you hear hundreds of times', () => {
  it('never come in the same shade twice in a row, and all shades are used', () => {
    const heard = Array.from({ length: 200 }, () => nextShade());
    heard.forEach((v, i) => expect(v).not.toBe(heard[i - 1]));
    expect(new Set(heard).size).toBe(SHADES.length);
    // Under 20 cents: a shade, not another note.
    for (const v of SHADES) expect(Math.abs(1200 * Math.log2(v.rate))).toBeLessThan(20);
  });

  it('music sinks after two passes and the next level lifts it again', () => {
    jest.useFakeTimers();
    const volume = jest.spyOn(backend, 'setMusicVolume').mockImplementation(() => undefined);
    const set = jest.spyOn(backend, 'setMusic').mockImplementation(() => undefined);
    Audio.music('calm');
    const full = set.mock.calls.at(-1)![1];
    jest.advanceTimersByTime(63_000);
    expect(volume).not.toHaveBeenCalled();
    jest.advanceTimersByTime(8_000);
    expect(volume.mock.calls.at(-1)![0]).toBeCloseTo(full * 0.45);
    Audio.music('calm');
    jest.advanceTimersByTime(1_000);
    expect(volume.mock.calls.at(-1)![0]).toBeCloseTo(full);
    Audio.music(null);
    jest.useRealTimers();
    volume.mockRestore();
    set.mockRestore();
  });
});

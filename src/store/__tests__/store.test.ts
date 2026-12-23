import type { SaveData } from '@/engine/save';

type Store = typeof import('../store');

/** A fresh copy of the store over a storage we control. */
function setup(initial: Record<string, string>) {
  jest.resetModules();
  const disk = new Map(Object.entries(initial));
  let release: () => void = () => undefined;
  const gate = new Promise<void>((r) => (release = r));
  jest.doMock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: {
      getItem: async (k: string) => {
        await gate;
        return disk.get(k) ?? null;
      },
      setItem: async (k: string, v: string) => void disk.set(k, v),
    },
  }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const store = require('../store') as Store;
  return { store, disk, release };
}

const KEY = 'millis.save.v1';
const reached = (json: string | undefined) => (JSON.parse(json ?? '{}') as SaveData).progress.highestReached;

describe('the save store', () => {
  it('never writes defaults over a save that has not loaded yet', async () => {
    const saved = JSON.stringify({ version: 1, progress: { highestReached: 23, keys: 4 } });
    const { store, disk, release } = setup({ [KEY]: saved });
    const loading = store.loadSave();
    await store.flushSave(); // the app goes to the background during launch
    expect(disk.get(KEY)).toBe(saved);
    release();
    await loading;
    expect(store.getSave().progress.highestReached).toBe(23);
    await store.flushSave();
    expect(reached(disk.get(KEY))).toBe(23);
  });

  it('keeps a copy of a save it cannot read', async () => {
    const { store, disk, release } = setup({ [KEY]: '{"version":1,"progress":{"highe' });
    release();
    await store.loadSave();
    expect(store.getSave().progress.highestReached).toBe(1);
    expect(disk.get('millis.save.unreadable')).toBe('{"version":1,"progress":{"highe');
  });

  it('says so when a write fails, and stops saying it once a write works', async () => {
    const { store, release } = setup({});
    release();
    await store.loadSave();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const disk = (require('@react-native-async-storage/async-storage') as { default: { setItem: (k: string, v: string) => Promise<void> } }).default;
    const works = disk.setItem;
    const quiet = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    disk.setItem = async () => Promise.reject(new Error('disk full'));
    await store.flushSave();
    expect(store.hasSaveProblem()).toBe(true);
    disk.setItem = works;
    await store.flushSave();
    expect(store.hasSaveProblem()).toBe(false);
    quiet.mockRestore();
  });

  it('never writes over a save it could not read', async () => {
    jest.resetModules();
    const written: string[] = [];
    let reads = 0;
    let failing = 9;
    jest.doMock('@react-native-async-storage/async-storage', () => ({
      __esModule: true,
      default: {
        getItem: async () => {
          reads += 1;
          if (failing-- > 0) throw new Error('storage is busy');
          return JSON.stringify({ progress: { highestReached: 23 } });
        },
        setItem: async (_k: string, v: string) => void written.push(v),
      },
    }));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const broken = require('../store') as Store;
    await broken.loadSave();
    broken.updateSave((x) => ({ ...x, photoWarningAck: true }));
    await broken.flushSave();
    expect(reads).toBe(2);
    expect(written).toEqual([]);
    expect(broken.hasSaveProblem()).toBe(true);

    // One hiccup is retried and changes nothing.
    jest.resetModules();
    failing = 1;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fine = require('../store') as Store;
    expect((await fine.loadSave()).progress.highestReached).toBe(23);
    expect(fine.hasSaveProblem()).toBe(false);
    warn.mockRestore();
  });
});

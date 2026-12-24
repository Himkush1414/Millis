/**
 * The app's single persistent store. Offline only: AsyncStorage holds one JSON document.
 * Components read with `useSave(selector)`; writes go through `updateSave` and are
 * debounced to storage (flushed immediately when the app goes to the background).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { defaultSave, isReadableSave, parseSave, SAVE_BACKUP_KEY, SAVE_KEY, type SaveData } from '@/engine/save';

let state: SaveData = defaultSave();
let loaded = false;
let writeTimer: ReturnType<typeof setTimeout> | null = null;
let problem = false;
/** The stored save exists but could not be read. Writing now would replace progress we never saw. */
let unread = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSave(): SaveData {
  return state;
}

export function isSaveLoaded(): boolean {
  return loaded;
}

function setProblem(p: boolean) {
  if (problem === p) return;
  problem = p;
  emit();
}

/** True while the last write failed, for example because the phone's storage is full. */
export function useSaveProblem(): boolean {
  return useSyncExternalStore(subscribe, hasSaveProblem, hasSaveProblem);
}

export function hasSaveProblem(): boolean {
  return problem;
}

export async function flushSave(): Promise<void> {
  // Until the stored save has been read, `state` is only the defaults. Writing it (for
  // example when the app is backgrounded during launch) would wipe the player's progress.
  if (!loaded || unread) return;
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  try {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(state));
    setProblem(false);
  } catch (e) {
    setProblem(true);
    console.warn('Millis: could not write save', e);
  }
}

function scheduleWrite() {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    void flushSave();
  }, 400);
}

export function updateSave(updater: (s: SaveData) => SaveData): void {
  const next = updater(state);
  if (next === state) return;
  state = next;
  emit();
  scheduleWrite();
}

/** Storage can be busy just after a phone starts. One failure is not an answer. */
async function readTwice(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(SAVE_KEY);
  } catch {
    await new Promise((ok) => setTimeout(ok, 300));
    return AsyncStorage.getItem(SAVE_KEY);
  }
}

export async function loadSave(): Promise<SaveData> {
  if (loaded) return state;
  try {
    const json = await readTwice();
    state = parseSave(json);
    // Unreadable data starts a fresh save, but the original is kept so it is never lost.
    if (json && !isReadableSave(json)) await AsyncStorage.setItem(SAVE_BACKUP_KEY, json);
  } catch (e) {
    console.warn('Millis: could not read save, playing without saving', e);
    state = defaultSave();
    unread = true;
    problem = true;
  }
  loaded = true;
  emit();
  return state;
}

/** Wipes local progress (Settings → Reset progress). Settings are kept. */
export async function resetProgress(): Promise<void> {
  const { settings, receipts } = state;
  // Receipts stay: without them, a purchase that is not closed yet would pay out again.
  state = { ...defaultSave(), settings, receipts, photoWarningAck: true };
  unread = false; // the player asked for a clean start
  emit();
  await flushSave();
}

AppState.addEventListener('change', (s) => {
  if (s !== 'active') void flushSave();
});

/**
 * Subscribe to a slice of the save. The selector must return a primitive or an
 * existing reference from the save (never a freshly built object).
 */
export function useSave<T>(selector: (s: SaveData) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

/** Connects the shop to the save, and picks up purchases that finish while the shop is closed. */
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { purchaseService } from '@/engine/purchase';
import { deliverKeys } from './actions';

let started = false;
/** Keys that came in by themselves and that the player has not been told about yet. */
let arrived = 0;
const listeners = new Set<() => void>();

function setArrived(n: number) {
  arrived = n;
  listeners.forEach((l) => l());
}

async function pickUp() {
  try {
    const { keys } = await purchaseService.restore();
    if (keys > 0) setArrived(arrived + keys);
  } catch {
    /* Offline, or no Play Store. The next start or return to the game tries again, and the shop says so if asked. */
  }
}

/** Call once the save is loaded. A slow payment, or a crash in the middle of one, is settled here. */
export function startPurchases() {
  if (started) return;
  started = true;
  purchaseService.start(deliverKeys, (keys) => setArrived(arrived + keys));
  void pickUp();
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void pickUp();
  });
}

export function useArrivedKeys(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => arrived,
    () => arrived,
  );
}

export function clearArrivedKeys() {
  if (arrived) setArrived(0);
}

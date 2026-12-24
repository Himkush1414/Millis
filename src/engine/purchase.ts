/**
 * PurchaseService: the one way the game sells anything. Three shops stand behind it:
 *   - the test shop (./testShop.ts) in development, Expo Go and preview builds. It charges nothing.
 *   - Google Play Billing (./playShop.ts) in Android store builds.
 *   - a closed shop everywhere else. It must never show a price it does not charge.
 * See docs/BILLING.md and docs/DECISIONS.md §8 and §32.
 */
import { PLAY_LICENSE_KEY } from './products';

export interface KeyProduct {
  id: string;
  keys: number;
  /** Display price string. From Google in a store build, made up in the test shop. */
  price: string;
  label: string;
  badge?: string;
}

/** pending: paid with cash or a slow card. The keys come once the money does. */
export type ShopTrouble = 'cancelled' | 'pending' | 'offline' | 'unavailable' | 'unverified' | 'error';

export type PurchaseResult =
  | { ok: true; productId: string; keys: number; transactionId: string }
  | { ok: false; reason: ShopTrouble; message: string };

export class ShopError extends Error {
  constructor(readonly reason: ShopTrouble, message: string) {
    super(message);
  }
}

/**
 * Puts bought keys into the save. `receipt` is unique for each purchase: the same one never counts twice.
 * `saved` is false if they are not on the disk yet, and then the purchase must not be closed.
 */
export type Deliver = (keys: number, receipt: string) => Promise<{ added: boolean; saved: boolean }>;

export interface PurchaseService {
  readonly isMock: boolean;
  /** Shown under the products. */
  readonly notice?: string;
  /** Rejects with a ShopError if the store cannot be reached. */
  listProducts(): Promise<KeyProduct[]>;
  /** The keys are in the save when this says ok. */
  purchase(productId: string): Promise<PurchaseResult>;
  /** Delivers purchases that were paid for and never arrived. Returns the keys added and how many are still unpaid. */
  restore(): Promise<{ keys: number; pending: number }>;
  /** Called once, after the save is loaded. `onArrival`: keys came in without the shop being asked. */
  start(deliver: Deliver, onArrival: (keys: number) => void): void;
}

const closedShop: PurchaseService = {
  isMock: false,
  listProducts: async () => [],
  purchase: async () => ({ ok: false, reason: 'unavailable', message: 'Nothing for sale' }),
  restore: async () => ({ keys: 0, pending: 0 }),
  start: () => undefined,
};

// Each require sits behind its condition, so a store build leaves the test shop out completely, and the web build
// and Expo Go never load the native billing code.
export const purchaseService: PurchaseService =
  __DEV__ || process.env.EXPO_PUBLIC_TEST_SHOP === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      new (require('./testShop') as typeof import('./testShop')).MockPurchaseService()
    : process.env.EXPO_OS === 'android'
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports
        (require('./playShop') as typeof import('./playShop')).openPlayShop(PLAY_LICENSE_KEY) ?? closedShop
      : closedShop;

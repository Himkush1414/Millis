/**
 * PurchaseService: the seam where real Google Play Billing will plug in later.
 * The only seller today is the test shop (./testShop.ts). See docs/DECISIONS.md §8.
 */
export interface KeyProduct {
  id: string;
  keys: number;
  /** Display price string. The mock uses placeholder prices. */
  price: string;
  label: string;
  badge?: string;
}

export type PurchaseResult =
  | { ok: true; productId: string; keys: number; transactionId: string }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'error'; message: string };

export interface PurchaseService {
  readonly isMock: boolean;
  /** Shown under the products. */
  readonly notice?: string;
  listProducts(): Promise<KeyProduct[]>;
  purchase(productId: string): Promise<PurchaseResult>;
}

/**
 * The test shop exists in development and in preview builds (EXPO_PUBLIC_TEST_SHOP=1 in eas.json).
 * A production build has nothing to sell until real billing is in: it must never show a price it
 * does not charge, or hand out keys for free.
 */
const closedShop: PurchaseService = {
  isMock: false,
  listProducts: async () => [],
  purchase: async () => ({ ok: false, reason: 'unavailable', message: 'Nothing for sale' }),
};

// The require sits behind the condition, so a production bundle leaves the test shop out completely.
export const purchaseService: PurchaseService =
  __DEV__ || process.env.EXPO_PUBLIC_TEST_SHOP === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      new (require('./testShop') as typeof import('./testShop')).MockPurchaseService()
    : closedShop;

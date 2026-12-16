/**
 * PurchaseService — the seam where real Google Play Billing will plug in later.
 *
 * ⚠️  MOCK ONLY. `MockPurchaseService` never charges anyone and never talks to a store.
 * It simulates a short delay and then "succeeds". Replace it with a real
 * implementation (e.g. react-native-iap / Play Billing) — see docs/DECISIONS.md.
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
  listProducts(): Promise<KeyProduct[]>;
  purchase(productId: string): Promise<PurchaseResult>;
}

export const KEY_PRODUCTS: readonly KeyProduct[] = [
  { id: 'keys_1', keys: 1, price: '$0.99', label: 'Single Key' },
  { id: 'keys_5', keys: 5, price: '$3.99', label: 'Key Ring', badge: 'Popular' },
  { id: 'keys_12', keys: 12, price: '$7.99', label: 'Key Vault', badge: 'Best value' },
];

export class MockPurchaseService implements PurchaseService {
  readonly isMock = true;
  private counter = 0;
  constructor(private readonly delayMs = 900) {}

  async listProducts(): Promise<KeyProduct[]> {
    return KEY_PRODUCTS.slice();
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    const product = KEY_PRODUCTS.find((p) => p.id === productId);
    if (!product) return { ok: false, reason: 'unavailable', message: 'Unknown product' };
    await new Promise((r) => setTimeout(r, this.delayMs));
    this.counter += 1;
    return { ok: true, productId, keys: product.keys, transactionId: `MOCK-${Date.now()}-${this.counter}` };
  }
}

export const purchaseService: PurchaseService = new MockPurchaseService();

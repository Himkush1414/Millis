/**
 * The test shop. It never charges anyone and never talks to a store: it waits a moment and says
 * yes. Only development and preview builds load this file (see ./purchase.ts).
 */
import type { KeyProduct, PurchaseResult, PurchaseService } from './purchase';

export const KEY_PRODUCTS: readonly KeyProduct[] = [
  { id: 'keys_1', keys: 1, price: '$0.99', label: 'Single Key' },
  { id: 'keys_5', keys: 5, price: '$3.99', label: 'Key Ring', badge: 'Popular' },
  { id: 'keys_12', keys: 12, price: '$7.99', label: 'Key Vault', badge: 'Best value' },
];

export class MockPurchaseService implements PurchaseService {
  readonly isMock = true;
  readonly notice = 'Test shop: nothing is charged.';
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

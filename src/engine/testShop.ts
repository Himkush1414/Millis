/**
 * The test shop. It never charges anyone and never talks to a store: it waits a moment and says
 * yes. Only development and preview builds load this file (see ./purchase.ts).
 */
import { KEY_PACKS } from './products';
import type { Deliver, KeyProduct, PurchaseResult, PurchaseService } from './purchase';

const PRICES: Record<string, string> = { keys_1: '$0.99', keys_5: '$3.99', keys_12: '$7.99' };
export const KEY_PRODUCTS: readonly KeyProduct[] = KEY_PACKS.map((p) => ({ ...p, price: PRICES[p.id] ?? '$0.00' }));

export class MockPurchaseService implements PurchaseService {
  readonly isMock = true;
  readonly notice = 'Test shop: nothing is charged.';
  private counter = 0;
  private deliver: Deliver | null = null;
  constructor(private readonly delayMs = 900) {}

  start(deliver: Deliver) {
    this.deliver = deliver;
  }

  async listProducts(): Promise<KeyProduct[]> {
    return KEY_PRODUCTS.slice();
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    const product = KEY_PRODUCTS.find((p) => p.id === productId);
    if (!product) return { ok: false, reason: 'unavailable', message: 'Unknown product' };
    await new Promise((r) => setTimeout(r, this.delayMs));
    this.counter += 1;
    const transactionId = `MOCK-${Date.now()}-${this.counter}`;
    await this.deliver?.(product.keys, transactionId);
    return { ok: true, productId, keys: product.keys, transactionId };
  }

  async restore() {
    return { keys: 0, pending: 0 };
  }
}

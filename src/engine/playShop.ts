/**
 * Google Play Billing through expo-iap. Only Android store builds load this file (see ./purchase.ts).
 *
 * The order is what keeps a paid key from being lost or counted twice:
 *   1. check: Google signed it, for this app, for a pack we sell, and it is paid.
 *   2. save the keys together with the purchase token.
 *   3. only then consume it, which also tells Google that it arrived.
 * If the app dies between 2 and 3, the next start finds the purchase again, sees its token in the save, and only
 * consumes it. Google refunds a purchase that was not consumed or acknowledged within three days.
 */
import type * as ExpoIap from 'expo-iap';
import { signedByPlay } from './playSignature';
import { KEY_PACKS, PACKAGE_NAME } from './products';
import { ShopError, type Deliver, type KeyProduct, type PurchaseResult, type PurchaseService, type ShopTrouble } from './purchase';

/** The part of expo-iap that is used, so that tests can stand in for Google. */
export type Store = Pick<typeof ExpoIap, 'initConnection' | 'fetchProducts' | 'requestPurchase' | 'getAvailablePurchases' | 'consumePurchaseAndroid' | 'purchaseUpdatedListener'>;
type Purchase = Pick<ExpoIap.Purchase, 'productId' | 'purchaseState' | 'purchaseToken'> & { dataAndroid?: string | null; signatureAndroid?: string | null };

type Settled = { state: 'ok'; productId: string; keys: number; token: string; added: boolean; closed: boolean } | { state: 'pending' } | { state: 'unverified' };

const TROUBLE: Record<string, ShopTrouble> = {
  'user-cancelled': 'cancelled',
  pending: 'pending',
  'deferred-payment': 'pending',
  'network-error': 'offline',
  'remote-error': 'offline',
  'service-disconnected': 'offline',
  'service-timeout': 'offline',
  'connection-closed': 'offline',
  'billing-unavailable': 'unavailable',
  'iap-not-available': 'unavailable',
  'feature-not-supported': 'unavailable',
  'item-unavailable': 'unavailable',
  'sku-not-found': 'unavailable',
  'init-connection': 'unavailable',
};
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
const troubleOf = (e: unknown): ShopTrouble => (e instanceof ShopError ? e.reason : (TROUBLE[codeOf(e)] ?? 'error'));

/** What Google signed. Everything the game acts on is read from here, not from the unsigned copy beside it. */
interface Signed { packageName: string; productId: string; purchaseToken: string; purchaseState: number; quantity: number }
function readSigned(p: Purchase, licenseKey: string): Signed | null {
  if (!p.dataAndroid || !p.signatureAndroid || !signedByPlay(p.dataAndroid, p.signatureAndroid, licenseKey)) return null;
  try {
    const d = JSON.parse(p.dataAndroid) as Partial<Signed>;
    if (d.packageName !== PACKAGE_NAME || typeof d.productId !== 'string' || typeof d.purchaseToken !== 'string' || !d.purchaseToken) return null;
    const quantity = Number.isInteger(d.quantity) && d.quantity! > 0 ? d.quantity! : 1;
    // In the signed data 0 is paid and 4 is waiting for the money.
    return { packageName: d.packageName, productId: d.productId, purchaseToken: d.purchaseToken, purchaseState: d.purchaseState ?? 0, quantity };
  } catch {
    return null;
  }
}

export class PlayPurchaseService implements PurchaseService {
  readonly isMock = false;
  private deliver: Deliver | null = null;
  private onArrival: (keys: number) => void = () => undefined;
  private connection: Promise<void> | null = null;
  private listening = false;
  private buying = false;
  private readonly told = new Set<string>();
  /** One run per purchase: Google reports the same one through the result, the listener and the list. */
  private readonly settling = new Map<string, Promise<Settled>>();

  constructor(private readonly store: Store, private readonly licenseKey: string) {}

  start(deliver: Deliver, onArrival: (keys: number) => void) {
    this.deliver = deliver;
    this.onArrival = onArrival;
  }

  private connect(): Promise<void> {
    this.connection ??= (async () => {
      if (!(await this.store.initConnection())) throw new ShopError('unavailable', 'Google Play is not available');
      if (this.listening) return;
      this.listening = true;
      // A slow payment can come through while the game is open.
      this.store.purchaseUpdatedListener((p) => {
        void this.settle(p)
          .then((s) => {
            const keys = this.news(s);
            if (keys) this.onArrival(keys);
          })
          .catch((e: unknown) => console.warn('Millis shop: a purchase could not be delivered yet', messageOf(e)));
      });
    })().catch((e: unknown) => {
      this.connection = null; // try again next time
      throw e;
    });
    return this.connection;
  }

  /** Keys the player has not been told about. While they are buying, the shop itself tells them. */
  private news(s: Settled): number {
    if (s.state !== 'ok' || !s.added || this.buying || this.told.has(s.token)) return 0;
    this.told.add(s.token);
    return s.keys;
  }

  private bought(s: Extract<Settled, { state: 'ok' }>): PurchaseResult {
    this.told.add(s.token);
    return { ok: true, productId: s.productId, keys: s.keys, transactionId: s.token };
  }

  private settle(p: Purchase): Promise<Settled> {
    // Not paid yet. The same token comes back later as purchased, so this answer is never kept.
    if (p.purchaseState !== 'purchased') return Promise.resolve({ state: 'pending' });
    const token = p.purchaseToken ?? '';
    const running = this.settling.get(token);
    if (running) return running;
    const run = this.settleOnce(p);
    this.settling.set(token, run);
    // Kept if it is closed for good. Otherwise the next look at Google's list tries again.
    const forget = () => void this.settling.delete(token);
    run.then((s) => (s.state === 'ok' && s.closed ? undefined : forget()), forget);
    return run;
  }

  private async settleOnce(p: Purchase): Promise<Settled> {
    const signed = readSigned(p, this.licenseKey);
    const pack = signed && KEY_PACKS.find((k) => k.id === signed.productId);
    if (!signed || !pack) return { state: 'unverified' };
    if (signed.purchaseState !== 0) return { state: 'pending' };
    if (!this.deliver) throw new Error('the save is not ready');
    const keys = pack.keys * signed.quantity;
    const { added, saved } = await this.deliver(keys, signed.purchaseToken);
    let closed = false;
    if (saved) {
      try {
        closed = (await this.store.consumePurchaseAndroid(signed.purchaseToken)) !== false;
      } catch (e) {
        // The keys are safe. The next start or return to the app closes the purchase.
        console.warn('Millis shop: could not close a purchase yet', messageOf(e));
      }
    }
    return { state: 'ok', productId: pack.id, keys, token: signed.purchaseToken, added, closed };
  }

  async listProducts(): Promise<KeyProduct[]> {
    try {
      await this.connect();
      const found = ((await this.store.fetchProducts({ skus: KEY_PACKS.map((p) => p.id), type: 'in-app' })) ?? []) as { id: string; displayPrice: string; nameAndroid?: string }[];
      return KEY_PACKS.flatMap((pack) => {
        const p = found.find((f) => f.id === pack.id);
        return p?.displayPrice ? [{ ...pack, label: p.nameAndroid || pack.label, price: p.displayPrice }] : [];
      });
    } catch (e) {
      throw new ShopError(troubleOf(e), messageOf(e));
    }
  }

  async purchase(productId: string): Promise<PurchaseResult> {
    if (this.buying) return { ok: false, reason: 'error', message: 'Another purchase is open' };
    this.buying = true;
    try {
      await this.connect();
      return await this.ask(productId, true);
    } catch (e) {
      return { ok: false, reason: troubleOf(e), message: messageOf(e) };
    } finally {
      this.buying = false;
    }
  }

  private async ask(productId: string, retry: boolean): Promise<PurchaseResult> {
    let answer: unknown;
    try {
      answer = await this.store.requestPurchase({ request: { google: { skus: [productId] } }, type: 'in-app' });
    } catch (e) {
      // An earlier purchase of this pack was never closed. Close it, then ask once more.
      if (codeOf(e) !== 'already-owned' || !retry) throw e;
      const late = await this.sweep();
      const mine = late.find((s) => s.state === 'ok' && s.added);
      if (mine?.state === 'ok') return this.bought(mine);
      if (late.some((s) => s.state === 'pending')) return { ok: false, reason: 'pending', message: 'An earlier payment is still open' };
      return this.ask(productId, false);
    }
    const list = (Array.isArray(answer) ? answer : [answer]).filter(Boolean) as Purchase[];
    const bought = list.find((p) => p.productId === productId);
    if (!bought) return { ok: false, reason: 'error', message: 'Google Play sent no purchase' };
    const s = await this.settle(bought);
    if (s.state === 'ok') return this.bought(s);
    return { ok: false, reason: s.state, message: s.state === 'pending' ? 'Waiting for the payment' : 'The purchase could not be checked' };
  }

  /** Everything Google still holds for this player: paid but not consumed, or waiting for the money. */
  private async sweep(): Promise<Settled[]> {
    const open = await this.store.getAvailablePurchases();
    const out: Settled[] = [];
    for (const p of open) if (KEY_PACKS.some((k) => k.id === p.productId)) out.push(await this.settle(p));
    return out;
  }

  async restore() {
    try {
      await this.connect();
      const all = await this.sweep();
      return {
        keys: all.reduce((n, s) => n + this.news(s), 0),
        pending: all.filter((s) => s.state === 'pending').length,
      };
    } catch (e) {
      throw new ShopError(troubleOf(e), messageOf(e));
    }
  }
}

/** Null without a licence key: what cannot be checked must not be sold. */
export function openPlayShop(licenseKey: string): PurchaseService | null {
  if (!licenseKey) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return new PlayPurchaseService(require('expo-iap') as typeof ExpoIap, licenseKey);
}

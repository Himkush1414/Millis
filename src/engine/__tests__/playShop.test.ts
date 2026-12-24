/// <reference types="node" />
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { signedByPlay, sha1 } from '../playSignature';
import { openPlayShop, PlayPurchaseService, type Store } from '../playShop';
import { KEY_PACKS, PACKAGE_NAME } from '../products';
import { ShopError } from '../purchase';

const pair = () => generateKeyPairSync('rsa', { modulusLength: 2048 });
const google = pair();
const pem = (k: ReturnType<typeof pair>) => k.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const KEY = pem(google);
const signature = (json: string, by = google) => sign('sha1', Buffer.from(json), by.privateKey).toString('base64');

type Held = Awaited<ReturnType<Store['getAvailablePurchases']>>[number];
function made(token: string, { id = 'keys_5', state = 0, quantity = 1, app = PACKAGE_NAME, by = google } = {}): Held {
  const dataAndroid = JSON.stringify({ orderId: 'GPA.1', packageName: app, productId: id, purchaseTime: 1, purchaseState: state, purchaseToken: token, quantity, acknowledged: false });
  return { productId: id, purchaseState: state === 0 ? 'purchased' : 'pending', purchaseToken: token, dataAndroid, signatureAndroid: signature(dataAndroid, by) } as unknown as Held;
}
const failure = (code: string) => Object.assign(new Error(code), { code });

/** Google Play and the save, both small enough to break on purpose. */
function world() {
  const w = {
    online: true, held: [] as Held[], consumed: [] as string[], consumeWorks: true, diskWorks: true,
    keys: 0, receipts: [] as string[], news: [] as number[], asked: 0,
    next: (): Held | Promise<Held> => { throw failure('user-cancelled'); },
    listener: (_: Held): void => undefined,
    open() {
      const store = {
        initConnection: async () => { if (!w.online) throw failure('service-disconnected'); return true; },
        fetchProducts: async () => [{ id: 'keys_12', displayPrice: '7,99 €', nameAndroid: 'Big box' }, { id: 'keys_1', displayPrice: '0,99 €' }, { id: 'other', displayPrice: '1 €' }],
        requestPurchase: async () => { w.asked++; const p = await w.next(); w.held.push(p); return [p]; },
        getAvailablePurchases: async () => w.held.slice(),
        consumePurchaseAndroid: async (token: string) => {
          if (!w.consumeWorks) throw failure('network-error');
          w.consumed.push(token);
          w.held = w.held.filter((p) => p.purchaseToken !== token);
          return true;
        },
        purchaseUpdatedListener: (l: (p: Held) => void) => { w.listener = l; return { remove() {} }; },
      } as unknown as Store;
      const shop = new PlayPurchaseService(store, KEY);
      shop.start(async (n, receipt) => {
        const added = !w.receipts.includes(receipt);
        if (added) { w.keys += n; w.receipts.push(receipt); }
        return { added, saved: w.diskWorks };
      }, (n) => w.news.push(n));
      return shop;
    },
  };
  return w;
}
const settle = () => new Promise((r) => setTimeout(r, 5));

beforeAll(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });

describe('Google\'s signature', () => {
  it('hashes like everybody else, at every length around a block', () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000]) {
      const b = randomBytes(n);
      expect(Buffer.from(sha1(new Uint8Array(b))).toString('hex')).toBe(createHash('sha1').update(b).digest('hex'));
    }
  });

  it('accepts what Google signed and nothing else', () => {
    const json = '{"productId":"keys_5","note":"é"}';
    const good = signature(json);
    expect(signedByPlay(json, good, KEY)).toBe(true);
    expect(signedByPlay(json.replace('5', '9'), good, KEY)).toBe(false);
    expect(signedByPlay(json, signature(json, pair()), KEY)).toBe(false);
    expect(signedByPlay(json, `${good.slice(0, 20)}AAAA${good.slice(24)}`, KEY)).toBe(false);
    for (const bad of ['', 'AAAA', '***']) expect(signedByPlay(json, bad, KEY)).toBe(false);
    for (const bad of ['', 'AAAA', KEY.slice(0, 60)]) expect(signedByPlay(json, good, bad)).toBe(false);
  });
});

it('needs nothing from the JavaScript engine that a phone might not have', () => {
  const had = { atob: globalThis.atob, TextEncoder: globalThis.TextEncoder };
  const json = '{"name":"Schlüssel 鍵 🔑"}';
  const good = signature(json);
  try {
    Object.assign(globalThis, { atob: undefined, TextEncoder: undefined });
    expect(signedByPlay(json, good, KEY)).toBe(true);
  } finally {
    Object.assign(globalThis, had);
  }
});

describe('the Google Play shop', () => {
  it('does not open without a licence key', () => expect(openPlayShop('')).toBeNull());

  it('shows Google\'s names and prices, in our order, and only packs we know', async () => {
    const list = await world().open().listProducts();
    expect(list.map((p) => [p.id, p.label, p.price, p.keys])).toEqual([['keys_1', 'Single Key', '0,99 €', 1], ['keys_12', 'Big box', '7,99 €', 12]]);
  });

  it('delivers, then closes the purchase, and tells once', async () => {
    const w = world();
    const shop = w.open();
    w.next = () => made('t1');
    const buying = shop.purchase('keys_5');
    await settle();
    expect(await buying).toMatchObject({ ok: true, keys: 5, transactionId: 't1' });
    // Google also reports it to the listener, and the app looks again when it comes back to the front.
    w.listener(made('t1'));
    expect(await shop.restore()).toEqual({ keys: 0, pending: 0 });
    await settle();
    expect(w).toMatchObject({ keys: 5, consumed: ['t1'], news: [] });
  });

  it('does not count twice when the app looks for purchases while one is finishing', async () => {
    const w = world();
    const shop = w.open();
    w.next = () => { const p = made('t1'); w.held.push(p); w.listener(p); void shop.restore(); return p; };
    expect(await shop.purchase('keys_5')).toMatchObject({ ok: true, keys: 5 });
    await settle();
    expect(w).toMatchObject({ keys: 5, consumed: ['t1'], news: [] });
  });

  it('allows the same pack again, and counts a quantity', async () => {
    const w = world();
    const shop = w.open();
    w.next = () => made('t1');
    await shop.purchase('keys_5');
    w.next = () => made('t2', { quantity: 3 });
    expect(await shop.purchase('keys_5')).toMatchObject({ ok: true, keys: 15 });
    expect(w.keys).toBe(20);
  });

  it.each([['user-cancelled', 'cancelled'], ['network-error', 'offline'], ['billing-unavailable', 'unavailable'], ['deferred-payment', 'pending'], ['something-new', 'error']])('%s becomes %s, without keys', async (code, reason) => {
    const w = world();
    w.next = () => { throw failure(code); };
    expect(await w.open().purchase('keys_5')).toMatchObject({ ok: false, reason });
    expect(w.keys).toBe(0);
  });

  it('waits for a slow payment and announces it when it clears', async () => {
    const w = world();
    const shop = w.open();
    w.next = () => made('slow', { state: 4 });
    expect(await shop.purchase('keys_5')).toMatchObject({ ok: false, reason: 'pending' });
    expect(await shop.restore()).toEqual({ keys: 0, pending: 1 });
    expect(w).toMatchObject({ keys: 0, consumed: [] });
    w.held = [made('slow')];
    w.listener(made('slow'));
    await settle();
    expect(w).toMatchObject({ keys: 5, consumed: ['slow'], news: [5] });
  });

  it('says it is offline, and works again once it is not', async () => {
    const w = world();
    w.online = false;
    const shop = w.open();
    await expect(shop.listProducts()).rejects.toMatchObject({ reason: 'offline' });
    await expect(shop.restore()).rejects.toBeInstanceOf(ShopError);
    expect(await shop.purchase('keys_5')).toMatchObject({ ok: false, reason: 'offline' });
    w.online = true;
    expect(await shop.listProducts()).toHaveLength(2);
  });

  it('after a crash before closing: closes it, without paying out again', async () => {
    const w = world();
    w.consumeWorks = false;
    w.next = () => made('t1');
    expect(await w.open().purchase('keys_5')).toMatchObject({ ok: true });
    w.consumeWorks = true;
    const next = w.open(); // the app starts again with the same save
    expect(await next.restore()).toEqual({ keys: 0, pending: 0 });
    expect(w).toMatchObject({ keys: 5, consumed: ['t1'] });
  });

  it('after a crash before saving: pays out on the next start', async () => {
    const w = world();
    w.held = [made('lost')];
    expect(await w.open().restore()).toEqual({ keys: 5, pending: 0 });
    expect(w).toMatchObject({ keys: 5, consumed: ['lost'] });
  });

  it('never closes a purchase whose keys are not on the disk', async () => {
    const w = world();
    const shop = w.open();
    w.diskWorks = false;
    w.next = () => made('t1');
    await shop.purchase('keys_5');
    expect(w.consumed).toEqual([]);
    w.diskWorks = true;
    await shop.restore();
    expect(w).toMatchObject({ keys: 5, consumed: ['t1'] });
  });

  it('gives nothing for a purchase that is forged, from another app, unsigned or unknown', async () => {
    const other = pair();
    const edited = made('x', { id: 'keys_1' }) as Held & { dataAndroid: string };
    edited.dataAndroid = edited.dataAndroid.replace('keys_1', 'keys_12');
    for (const p of [made('x', { by: other }), made('x', { app: 'com.other' }), made('x', { id: 'gold' }), edited, { ...made('x'), signatureAndroid: null } as unknown as Held]) {
      const w = world();
      w.next = () => ({ ...p, productId: 'keys_5' }) as Held;
      expect(await w.open().purchase('keys_5')).toMatchObject({ ok: false, reason: 'unverified' });
      expect(w).toMatchObject({ keys: 0, consumed: [] });
    }
    // Paid according to the unsigned copy, still open according to Google.
    const w = world();
    w.next = () => ({ ...made('x', { state: 4 }), purchaseState: 'purchased' }) as Held;
    expect(await w.open().purchase('keys_5')).toMatchObject({ ok: false, reason: 'pending' });
    expect(w.keys).toBe(0);
  });

  it('settles an unclosed earlier purchase that blocks a new one', async () => {
    const w = world();
    const shop = w.open();
    w.held = [made('old')];
    w.receipts = ['old']; // paid out before, never closed
    w.next = () => { if (w.held.length) throw failure('already-owned'); return made('new'); };
    expect(await shop.purchase('keys_5')).toMatchObject({ ok: true, transactionId: 'new' });
    expect(w).toMatchObject({ keys: 5, consumed: ['old', 'new'], asked: 2 });
  });

  it('opens one purchase at a time', async () => {
    const w = world();
    const shop = w.open();
    let finish: (p: Held) => void = () => undefined;
    w.next = () => new Promise((r) => { finish = r; });
    const first = shop.purchase('keys_5');
    await settle();
    expect(await shop.purchase('keys_1')).toMatchObject({ ok: false, reason: 'error' });
    finish(made('t1'));
    expect(await first).toMatchObject({ ok: true });
  });
});

it('uses product ids Google accepts', () => {
  for (const p of KEY_PACKS) expect(p.id).toMatch(/^[a-z0-9][a-z0-9_.]*$/);
});

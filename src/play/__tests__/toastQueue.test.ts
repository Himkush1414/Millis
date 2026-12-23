import { dropToast, pushToast, TOAST_LIMIT, toastMs, wasRead, type ToastItem } from '../toastQueue';

const item = (id: number, text = `toast ${id}`): ToastItem => ({ id, text, icon: 'key', color: '#FFFFFF' });

describe('toast queue', () => {
  it('keeps first come first served', () => {
    const q = [item(1), item(2), item(3)].reduce<readonly ToastItem[]>(pushToast, []);
    expect(q.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(dropToast(q, 1).map((t) => t.id)).toEqual([2, 3]);
  });

  it('never queues the same words twice', () => {
    const q = pushToast([], item(1, 'Checkpoint: level 10'));
    expect(pushToast(q, item(2, 'Checkpoint: level 10'))).toBe(q);
  });

  it('stays short', () => {
    let q: readonly ToastItem[] = [];
    for (let i = 0; i < 20; i++) q = pushToast(q, item(i));
    expect(q).toHaveLength(TOAST_LIMIT);
  });

  it('shows longer texts for longer, within limits', () => {
    expect(toastMs('Hi')).toBe(2000);
    expect(toastMs('x'.repeat(30))).toBe(2400);
    expect(toastMs('x'.repeat(500))).toBe(4000);
  });

  it('brings back a toast that play cut off before it could be read', () => {
    expect(wasRead(200)).toBe(false);
    expect(wasRead(1500)).toBe(true);
  });

  it('leaves the queue alone when the toast is already gone', () => {
    const q = [item(1)];
    expect(dropToast(q, 9)).toBe(q);
  });
});

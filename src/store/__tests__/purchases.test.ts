import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAX_RECEIPTS, sanitizeSave, SAVE_KEY, type SaveData } from '@/engine/save';
import { purchaseService } from '@/engine/purchase';
import { deliverKeys } from '../actions';
import { startPurchases } from '../purchases';
import { getSave, loadSave, resetProgress } from '../store';

const onDisk = async () => JSON.parse((await AsyncStorage.getItem(SAVE_KEY)) ?? '{}') as SaveData;

it('does not call keys saved before the save was read', async () => {
  expect(await deliverKeys(0, 'early')).toMatchObject({ saved: false });
});

describe('bought keys', () => {
  beforeAll(async () => { await loadSave(); });

  it('are on the disk with their receipt before the purchase is closed', async () => {
    const before = getSave().progress.keys;
    expect(await deliverKeys(5, 'a')).toEqual({ added: true, saved: true });
    const disk = await onDisk();
    expect(disk.progress.keys).toBe(before + 5);
    expect(disk.receipts).toContain('a');
    expect(await deliverKeys(5, 'a')).toEqual({ added: false, saved: true });
    expect(getSave().progress.keys).toBe(before + 5);
  });

  it('are not called saved when the disk is full', async () => {
    jest.spyOn(console, 'warn').mockImplementationOnce(() => undefined);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('full'));
    expect(await deliverKeys(1, 'b')).toEqual({ added: true, saved: false });
    expect(await deliverKeys(1, 'b')).toEqual({ added: false, saved: true });
  });

  it('keep their receipts when progress is erased', async () => {
    await resetProgress();
    expect(getSave().receipts).toContain('a');
    expect(await deliverKeys(5, 'a')).toMatchObject({ added: false });
  });

  it('arrive from the test shop through the same door', async () => {
    startPurchases();
    const before = getSave().progress.keys;
    expect(await purchaseService.purchase('keys_12')).toMatchObject({ ok: true, keys: 12 });
    expect(getSave().progress.keys).toBe(before + 12);
  });
});

it('reads old saves, and keeps the receipt list short', () => {
  expect(sanitizeSave({ progress: { keys: 3 } }).receipts).toEqual([]);
  expect(sanitizeSave({ receipts: [1, 'x', null, ...Array.from({ length: 80 }, (_, i) => `r${i}`)] }).receipts).toHaveLength(MAX_RECEIPTS);
});

/**
 * Key shop. Which shop stands behind it is decided in src/engine/purchase.ts: the test shop in development and
 * preview builds, Google Play in store builds. The keys are already in the save when a purchase says ok.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { plural } from '@/engine/plural';
import { purchaseService, ShopError, type KeyProduct, type ShopTrouble } from '@/engine/purchase';
import { useSave } from '@/store/store';
import { palette } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { KeyCount, Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

/** One, two or three keys fanned out, so a bigger pack looks bigger. */
function KeyPile({ n }: { n: number }) {
  return (
    <View style={styles.pile}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ position: 'absolute', transform: [{ translateX: (i - (n - 1) / 2) * 13 }, { rotate: `${(i - (n - 1) / 2) * 18}deg` }] }}>
          <Icon name="key" size={34} color={palette.gold} strokeWidth={3} />
        </View>
      ))}
    </View>
  );
}

type Mood = 'cheer' | 'idle' | 'sad';

/** What the shop says. Nobody reads "you weren't charged" unless that is certain. */
const TROUBLE: Record<ShopTrouble, string> = {
  cancelled: 'No problem. Nothing was charged.',
  pending: 'Your payment is on its way. The keys come as soon as it clears.',
  offline: 'Google Play can\'t be reached. Check your connection and try again.',
  unavailable: 'Google Play can\'t sell this here right now.',
  unverified: 'That purchase could not be checked, so no keys yet. Google refunds it within three days.',
  error: 'That didn\'t go through. If you did pay, your keys will come by themselves.',
};

export default function Shop() {
  const keys = useSave((s) => s.progress.keys);
  const [products, setProducts] = useState<KeyProduct[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; mood: Mood } | null>(null);
  const [closed, setClosed] = useState<ShopTrouble | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    setClosed(null);
    try {
      const list = await purchaseService.listProducts();
      if (alive.current) setProducts(list);
    } catch (e) {
      if (alive.current) setClosed(e instanceof ShopError ? e.reason : 'error');
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  const say = (text: string, mood: Mood) => {
    if (!alive.current) return;
    setBusy(null);
    if (mood === 'cheer') haptic('clear');
    if (mood !== 'idle') Audio.play(mood === 'cheer' ? 'purchase' : 'ui_error');
    setNote({ text, mood });
  };
  /** Changing your mind or waiting for a payment is not a failure. */
  const trouble = (t: ShopTrouble) => say(TROUBLE[t], t === 'cancelled' || t === 'pending' ? 'idle' : 'sad');

  const buy = async (p: KeyProduct) => {
    setBusy(p.id);
    const res = await purchaseService.purchase(p.id);
    if (res.ok) say(`${plural(res.keys, 'key')} added. Thank you.`, 'cheer');
    else trouble(res.reason);
  };

  const restore = async () => {
    setBusy('restore');
    try {
      const { keys: found, pending } = await purchaseService.restore();
      if (found) say(`Found. ${plural(found, 'key')} added.`, 'cheer');
      else if (pending) trouble('pending');
      else say('Nothing is missing. Every key you bought is here.', 'idle');
    } catch (e) {
      trouble(e instanceof ShopError ? e.reason : 'error');
    }
  };

  return (
    <Screen title="Keys" right={<KeyCount keys={keys} />}>
      {/* Facts only. Nobody from the cast stands here: a friend should not ask you for money. */}
      <View style={{ gap: 4, paddingHorizontal: 4, paddingBottom: 2 }}>
        <AppText variant="title" sign style={{ fontSize: 20 }}>What a key does</AppText>
        <AppText variant="body" sign>After a miss, a key lets you carry on from that hit instead of the last checkpoint. One key per run. You never need one to finish the game.</AppText>
      </View>

      {note ? (
        <Card key={note.text} tint={note.mood === 'cheer' ? palette.good : note.mood === 'sad' ? palette.warn : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
          <Icon name={note.mood === 'cheer' ? 'check' : note.mood === 'sad' ? 'warn' : 'key'} size={24} color={note.mood === 'cheer' ? palette.good : note.mood === 'sad' ? palette.warn : palette.gold} />
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <AppText variant="body">{note.text}</AppText>
          </View>
        </Card>
      ) : null}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 }}>
        <Icon name="flag" size={30} color={palette.gold} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">Free keys</AppText>
          <AppText variant="small" color={palette.textDim}>One the first time you reach level 5, 10, 15 and every fifth level after.</AppText>
        </View>
      </Card>

      {products.map((p, i) => (
        <Card key={p.id} tint={p.badge ? palette.gold : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16 }}>
          <KeyPile n={Math.min(3, i + 1)} />
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{p.label}</AppText>
            <AppText variant="small" color={palette.textDim}>{plural(p.keys, 'key')}</AppText>
            {p.badge ? <AppText variant="small" color={palette.gold}>{p.badge}</AppText> : null}
          </View>
          {busy === p.id ? (
            <ActivityIndicator color={palette.gold} style={{ width: 104 }} />
          ) : (
            <Button label={p.price} variant="gold" size="sm" disabled={!!busy} onPress={() => void buy(p)} accessibilityLabel={`Buy ${p.label}, ${plural(p.keys, 'key')}, for ${p.price}${purchaseService.isMock ? '. Demo, no charge' : ''}`} style={{ minWidth: 104 }} />
          )}
        </Card>
      ))}

      {closed ? (
        <Card style={{ gap: 12 }}>
          <AppText variant="body" color={palette.textDim}>{TROUBLE[closed === 'error' ? 'offline' : closed]}</AppText>
          <Button label="Try again" variant="secondary" size="sm" onPress={() => void load()} />
        </Card>
      ) : null}
      {products.length > 0 ? <Button label={busy === 'restore' ? 'Looking…' : 'Missing keys you paid for?'} variant="ghost" size="sm" disabled={!!busy} onPress={() => void restore()} /> : null}

      {purchaseService.notice ? <AppText variant="small" sign align="center">{purchaseService.notice}</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pile: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center' },
});

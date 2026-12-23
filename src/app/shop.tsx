/**
 * Key shop. The test shop (src/engine/purchase.ts) shows in development and preview builds only.
 * No real money is involved. See docs/DECISIONS.md for adding Google Play Billing.
 */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { plural } from '@/engine/plural';
import { purchaseService, type KeyProduct } from '@/engine/purchase';
import { grantPurchasedKeys } from '@/store/actions';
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

export default function Shop() {
  const keys = useSave((s) => s.progress.keys);
  const [products, setProducts] = useState<KeyProduct[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; happy: boolean } | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    void purchaseService.listProducts().then((p) => alive.current && setProducts(p));
    return () => {
      alive.current = false;
    };
  }, []);

  const buy = async (p: KeyProduct) => {
    setBusy(p.id);
    const res = await purchaseService.purchase(p.id);
    if (res.ok) grantPurchasedKeys(res.keys);
    if (!alive.current) return;
    setBusy(null);
    Audio.play(res.ok ? 'purchase' : 'ui_error');
    if (res.ok) haptic('clear');
    setNote(res.ok ? { text: `Shiny! ${plural(res.keys, 'key')} for you.`, happy: true } : { text: 'That didn\'t go through. You weren\'t charged.', happy: false });
  };

  return (
    <Screen title="Keys" right={<KeyCount keys={keys} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -10 }}>
        <Character id="milli" expression={note ? (note.happy ? 'cheer' : 'sad') : 'idle'} size={136} />
        <View style={{ flex: 1 }}>
          <SpeechBubble key={note?.text} speaker="milli" text={note?.text ?? 'Missed? A key puts you right back in. Once per run!'} />
        </View>
      </View>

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
            {p.badge ? <AppText variant="small" color={palette.gold}>{p.badge}</AppText> : null}
          </View>
          {busy === p.id ? (
            <ActivityIndicator color={palette.gold} style={{ width: 104 }} />
          ) : (
            <Button label={p.price} variant="gold" size="sm" disabled={!!busy} onPress={() => void buy(p)} accessibilityLabel={`Buy ${p.label} for ${p.price}${purchaseService.isMock ? '. Demo, no charge' : ''}`} style={{ width: 104 }} />
          )}
        </Card>
      ))}

      {purchaseService.notice ? <AppText variant="small" sign align="center">{purchaseService.notice}</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pile: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center' },
});

/**
 * Key shop. ⚠️ DEMO ONLY — backed by MockPurchaseService (src/engine/purchase.ts).
 * No real money is involved. See docs/DECISIONS.md for adding Google Play Billing.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Appear, MOTION } from '@/anim/motion';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { purchaseService, type KeyProduct } from '@/engine/purchase';
import { grantPurchasedKeys } from '@/store/actions';
import { useSave } from '@/store/store';
import { fonts, palette, radius, withAlpha } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { plural } from '@/engine/plural';

export default function Shop() {
  const keys = useSave((s) => s.progress.keys);
  const [products, setProducts] = useState<KeyProduct[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [thanks, setThanks] = useState<number | null>(null);

  useEffect(() => {
    void purchaseService.listProducts().then(setProducts);
  }, []);

  const buy = async (p: KeyProduct) => {
    setBusy(p.id);
    const res = await purchaseService.purchase(p.id);
    setBusy(null);
    if (res.ok) {
      grantPurchasedKeys(res.keys);
      Audio.play('purchase');
      haptic('clear');
      setThanks(res.keys);
    } else {
      Audio.play('ui_error');
    }
  };

  return (
    <Screen title="Shop" subtitle="A key revives you once per run">
      <Glass strong style={styles.balance}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" color={palette.textMute}>Your keys</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="key" size={24} color={palette.gold} />
            <AppText variant="monoBig" color={palette.gold}>{keys}</AppText>
          </View>
        </View>
        <AppText variant="caption" color={palette.textDim} style={{ flex: 1.3 }}>
          {thanks ? `+${plural(thanks, 'key')} added.` : 'You also earn a free key the first time you reach levels 5, 10, 15 and so on.'}
        </AppText>
      </Glass>

      {products.map((p, i) => (
        <Appear key={p.id} delay={i * MOTION.stagger}>
          <View style={styles.product}>
            <View style={styles.keyIcon}>
              <AppText style={{ fontFamily: fonts.monoBold, fontSize: 18 }} color={palette.gold}>×{p.keys}</AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{p.label}</AppText>
              {p.badge ? <AppText variant="caption" color={palette.gold}>{p.badge}</AppText> : null}
            </View>
            {busy === p.id ? (
              <ActivityIndicator color={palette.gold} style={{ width: 88 }} />
            ) : (
              <Button label={p.price} variant="gold" size="sm" disabled={!!busy} onPress={() => void buy(p)} accessibilityLabel={`Buy ${p.label} for ${p.price}. Demo, no charge`} style={{ minWidth: 88 }} />
            )}
          </View>
        </Appear>
      ))}

      {purchaseService.isMock ? (
        <AppText variant="caption" color={palette.textMute} align="center" style={{ marginTop: 4 }}>
          Purchases are simulated in this build. Nothing is charged.
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  product: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.md,
    backgroundColor: 'rgba(17,19,32,0.7)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  keyIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(palette.gold, 0.1) },
});

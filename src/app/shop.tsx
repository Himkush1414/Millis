/**
 * Key shop. ⚠️ DEMO ONLY — backed by MockPurchaseService (src/engine/purchase.ts).
 * No real money is involved. See docs/DECISIONS.md for adding Google Play Billing.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { Character } from '@/characters/Character';
import { purchaseService, type KeyProduct } from '@/engine/purchase';
import { grantPurchasedKeys } from '@/store/actions';
import { useSave } from '@/store/store';
import { palette, radius, withAlpha } from '@/theme/tokens';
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
    <Screen title="Shop" subtitle="Keys let you revive once per run">
      {purchaseService.isMock ? (
        <View style={styles.demo}>
          <Icon name="info" size={18} color={palette.warn} />
          <AppText variant="small" color={palette.warn} style={{ flex: 1 }}>
            Demo store. Purchases are simulated and free — no payment is taken. Real billing is not connected yet.
          </AppText>
        </View>
      ) : null}
      <Glass strong tint={palette.gold} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Character id={thanks ? 'aurum' : 'milli'} expression={thanks ? 'hype' : 'idle'} size={84} tier="legendary" />
        <View style={{ flex: 1 }}>
          <AppText variant="label" color={palette.textDim}>Your keys</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="key" size={26} color={palette.gold} />
            <AppText variant="monoBig" color={palette.gold}>{keys}</AppText>
          </View>
          <AppText variant="caption" color={palette.textDim}>
            {thanks ? `+${plural(thanks, 'key')}! Thank you!` : 'Earn one free key the first time you reach each fifth level.'}
          </AppText>
        </View>
      </Glass>
      {products.map((p, i) => (
        <Animated.View key={p.id} entering={FadeInUp.delay(i * 80)}>
          <Glass style={styles.product} tint={p.badge ? palette.gold : undefined}>
            <View style={styles.keyIcon}>
              <Icon name="key" size={28} color={palette.gold} />
              <AppText variant="mono" color={palette.gold}>×{p.keys}</AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{p.label}</AppText>
              {p.badge ? <AppText variant="micro" color={palette.gold}>{p.badge.toUpperCase()}</AppText> : null}
            </View>
            {busy === p.id ? (
              <ActivityIndicator color={palette.gold} />
            ) : (
              <Button label={p.price} variant="gold" size="sm" disabled={!!busy} onPress={() => void buy(p)} accessibilityLabel={`Buy ${p.label} for ${p.price} (demo)`} />
            )}
          </Glass>
        </Animated.View>
      ))}
      {thanks ? (
        <Animated.View entering={ZoomIn} style={{ alignItems: 'center' }}>
          <AppText variant="caption" color={palette.textMute}>Simulated transaction · no charge</AppText>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  demo: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: withAlpha(palette.warn, 0.1), borderWidth: 1, borderColor: withAlpha(palette.warn, 0.35) },
  product: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  keyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(palette.gold, 0.1) },
});

/** First-launch photosensitivity warning with the comfort settings right there. */
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ackPhotoWarning, updateSettings } from '@/store/actions';
import { useSave } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/Text';

export default function Warning() {
  const s = useSave((x) => x.settings);
  return (
    <View style={{ flex: 1 }}>
      <Background theme={tierThemes.warmup} intensity={0.4} />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.col}>
            <View style={styles.iconWrap}>
              <Icon name="eye" size={34} color={palette.warn} />
            </View>
            <AppText variant="display" align="center">Before you play</AppText>
            <AppText variant="body" color={palette.textDim} align="center" style={{ marginTop: 12 }}>
              Millis uses flashing lights, fast motion and sudden sounds. A very small number of people may experience
              seizures when exposed to certain light patterns. If you or anyone in your family has a history of epilepsy,
              please talk to a doctor before playing. Stop immediately if you feel dizzy, see altered vision, or have any
              involuntary movement.
            </AppText>
            <Glass style={{ marginTop: 24, gap: 18 }}>
              <Row label="Reduce flashing" desc="Soft fades instead of flashes." value={s.reduceFlashing} onChange={(v) => updateSettings({ reduceFlashing: v })} />
              <Row label="Reduce motion" desc="Calmer backgrounds, no screen shake." value={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
            </Glass>
            <AppText variant="caption" color={palette.textMute} align="center" style={{ marginTop: 12 }}>
              You can change these any time in Settings → Accessibility.
            </AppText>
            <Button
              label="I understand"
              size="lg"
              style={{ marginTop: 28, alignSelf: 'stretch' }}
              onPress={() => {
                ackPhotoWarning();
                router.replace('/menu');
              }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Row({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{label}</AppText>
        <AppText variant="small" color={palette.textDim}>{desc}</AppText>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: tierThemes.warmup.primary, false: '#333' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  col: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  iconWrap: { alignSelf: 'center', width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,179,71,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
});

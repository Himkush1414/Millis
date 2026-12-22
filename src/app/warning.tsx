/** First launch: the photosensitivity warning, with the comfort settings right there. */
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { ackPhotoWarning, updateSettings } from '@/store/actions';
import { Zoom } from '@/stage/zoom';
import { useSave } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/Text';
import { Toggle } from '@/ui/Toggle';

export default function Warning() {
  const s = useSave((x) => x.settings);
  return (
    <View style={{ flex: 1 }}>
      <Background theme={tierThemes.warmup} dim={0.35} />
      <Zoom>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <Appear exit={false} style={{ width: '100%', maxWidth: 480, gap: 16 }}>
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Icon name="warn" size={34} color={palette.gold} />
                <AppText variant="title" style={{ flex: 1 }}>Before you play</AppText>
              </View>
              <AppText variant="body">
                Millis has flashing lights, fast motion and sudden sounds. For a very small number of people, patterns
                like these can trigger a seizure.
              </AppText>
              <AppText variant="body">
                If you or someone in your family has epilepsy, talk to a doctor first. Stop right away if you feel dizzy,
                your sight changes, or your body moves on its own.
              </AppText>
              <View style={{ height: 2, backgroundColor: palette.surfaceHi, marginVertical: 2 }} />
              <Toggle label="Reduce flashing" desc="Soft fades instead of flashes." value={s.reduceFlashing} onChange={(v) => updateSettings({ reduceFlashing: v })} />
              <Toggle label="Reduce motion" desc="No shaking, sliding or floating." value={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
              <AppText variant="small" color={palette.textDim}>Both are in Settings if you change your mind.</AppText>
            </Card>
            <Button
              label="I understand"
              size="lg"
              variant="gold"
              onPress={() => {
                ackPhotoWarning();
                router.replace('/menu');
              }}
            />
          </Appear>
        </ScrollView>
      </Zoom>
    </View>
  );
}

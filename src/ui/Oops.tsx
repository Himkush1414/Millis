/** What a player sees if the app breaks. No error text: it would help nobody holding a phone. */
import { StyleSheet, View } from 'react-native';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { Zoom } from '@/stage/zoom';
import { palette } from '@/theme/tokens';
import { Button } from './Button';
import { AppText } from './Text';

export function Oops({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Zoom style={styles.center}>
        <View style={styles.col}>
          <View style={{ alignItems: 'center' }}>
            <Character id="milli" expression="sad" size={260} still />
            <View style={{ marginTop: -34 }}>
              <SpeechBubble speaker="milli" text="Sorry. That one is on me." align="center" />
            </View>
          </View>
          <AppText variant="title" align="center">Something broke</AppText>
          <AppText variant="body" align="center" color={palette.textDim}>It was not you. Your progress is saved on this device.</AppText>
          <Button label="Back to the menu" icon="home" variant="gold" size="lg" onPress={onRetry} style={{ alignSelf: 'stretch' }} />
        </View>
      </Zoom>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink },
  center: { alignItems: 'center', justifyContent: 'center' },
  col: { width: '100%', maxWidth: 420, padding: 24, gap: 16, alignItems: 'center' },
});

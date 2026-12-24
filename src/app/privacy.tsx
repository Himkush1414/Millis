/** The privacy policy, readable offline. The text is shared with the web page: src/engine/privacy.ts. */
import { View } from 'react-native';
import { PRIVACY, PRIVACY_DATE } from '@/engine/privacy';
import { palette } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function Privacy() {
  return (
    <Screen title="Privacy">
      <Card style={{ gap: 18 }}>
        {PRIVACY.map((p) => (
          <View key={p.title} style={{ gap: 6 }}>
            <AppText variant="heading">{p.title}</AppText>
            <AppText variant="body" color={palette.textDim}>{p.text}</AppText>
            {p.list?.map((l) => (
              <View key={l} style={{ flexDirection: 'row', gap: 8 }}>
                <AppText variant="body" color={palette.gold}>•</AppText>
                <AppText variant="body" color={palette.textDim} style={{ flex: 1 }}>{l}</AppText>
              </View>
            ))}
          </View>
        ))}
        <AppText variant="small" color={palette.textMute}>{PRIVACY_DATE}</AppText>
      </Card>
    </Screen>
  );
}

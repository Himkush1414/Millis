/** How to play, on one page. Each level explains its own rule; this is what they all share. */
import { View } from 'react-native';
import { CHECKPOINT_STEP, LEARNING_LEVELS } from '@/engine/progress';
import { palette } from '@/theme/tokens';
import { Card } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const PARTS: readonly { icon: IconName; color: string; title: string; text: string }[] = [
  { icon: 'target', color: palette.gold, title: 'One rule per level', text: 'Fifty levels, fifty little games. Read the line at the top, then trust your hands. Fill the bar to clear the level.' },
  { icon: 'heart', color: '#FF7D90', title: 'Second chances', text: 'A heart forgives a miss and you keep your hits. You get three at first, fewer later on.' },
  { icon: 'flag', color: palette.gold, title: 'Checkpoints', text: `Levels 1 to ${LEARNING_LEVELS} let you try again right there. After that you go back to a checkpoint, one every ${CHECKPOINT_STEP} levels.` },
  { icon: 'key', color: palette.gold, title: 'Keys', text: 'Out of hearts? A key carries on from the same hit, once per run. You earn one at every checkpoint you reach.' },
  { icon: 'ear', color: palette.spark, title: 'Sound helps', text: 'Levels 13 and 48 are played by ear. Playing quietly? Turn on Visual sound cues in Settings.' },
];

export default function HowToPlay() {
  return (
    <Screen title="How to play">
      <Card style={{ gap: 20 }}>
        {PARTS.map((p) => (
          <View key={p.title} style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name={p.icon} size={26} color={p.color} />
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="heading">{p.title}</AppText>
              <AppText variant="body" color={palette.textDim}>{p.text}</AppText>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

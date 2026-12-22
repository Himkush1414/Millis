/** The one confirmation dialog. The safe choice is the big one; tapping outside keeps things as they are. */
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { Zoom } from '@/stage/zoom';
import { palette } from '@/theme/tokens';
import { Button } from './Button';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { AppText } from './Text';

export function Dialog({ visible, icon = 'warn', title, body, keep, act, onKeep, onAct }: { visible: boolean; icon?: IconName; title: string; body: string; keep: string; act: string; onKeep: () => void; onAct: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onKeep} statusBarTranslucent>
      <View style={styles.shade}>
        <Zoom style={styles.wrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onKeep} accessibilityLabel={keep} />
        {visible ? (
          <Appear style={{ width: '100%', maxWidth: 400 }}>
            <Card style={{ gap: 12, padding: 22, alignItems: 'stretch' }}>
              <View style={{ alignItems: 'center' }}>
                <Icon name={icon} size={44} color={palette.gold} />
              </View>
              <AppText variant="title" align="center">{title}</AppText>
              <AppText variant="body" align="center" color={palette.textDim} style={{ marginBottom: 6 }}>{body}</AppText>
              <Button label={keep} variant="gold" onPress={onKeep} />
              <Button label={act} variant="danger" onPress={onAct} />
            </Card>
          </Appear>
        ) : null}
        </Zoom>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(18,16,58,0.72)' },
  wrap: { alignItems: 'center', justifyContent: 'center', padding: 20 },
});

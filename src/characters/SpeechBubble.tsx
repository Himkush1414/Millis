/**
 * A character's line: a dark plate, their name in their own colour, their words. The whole line
 * is there at once, because reading should never wait for an effect. Two soft notes stand in for a voice.
 */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Appear } from '@/anim/motion';
import { Audio } from '@/audio';
import type { CastId } from '@/engine/progress';
import { EDGE, fonts } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { CAST } from './cast';

export function SpeechBubble({ speaker, text, voice = true, align = 'left' }: { speaker: CastId; text: string; voice?: boolean; align?: 'left' | 'center' }) {
  const member = CAST[speaker];
  useEffect(() => {
    if (!voice) return;
    // A question rises, everything else falls.
    const up = text.includes('?');
    Audio.play(`voice_${speaker}_${up ? 0 : 1}`, 0.7);
    const t = setTimeout(() => Audio.play(`voice_${speaker}_${up ? 1 : 0}`, 0.6), 150);
    return () => clearTimeout(t);
  }, [text, speaker, voice]);

  return (
    <View accessible accessibilityLabel={`${member.name}: ${text}`} style={[styles.plate, align === 'center' && { alignSelf: 'center', alignItems: 'center' }]}>
      <AppText style={styles.name} color={member.colors.glow}>{member.name}</AppText>
      <Appear key={text} from="none">
        <AppText style={styles.text} align={align}>{text}</AppText>
      </Appear>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { maxWidth: 440, paddingTop: 9, paddingBottom: 12, paddingHorizontal: 18, borderRadius: 18, borderWidth: 1, borderColor: EDGE.panel, backgroundColor: 'rgba(16,12,40,0.74)', gap: 1 },
  name: { fontFamily: fonts.displaySemi, fontSize: 12, lineHeight: 18, letterSpacing: 0.6 },
  text: { fontFamily: fonts.bodySemi, fontSize: 17, lineHeight: 23 },
});

/**
 * Typewriter speech bubble with blip-speech: each character's voice blips play in sync
 * with the text as it types out. Tap to finish instantly.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Audio, type SoundName } from '@/audio';
import type { CastId } from '@/engine/progress';
import { fonts, palette, radius, withAlpha } from '@/theme/tokens';
import { AppText } from '@/ui/Text';
import { CAST } from './cast';

export function SpeechBubble({ speaker, text, onDone, tail = 'left', compact, voice = true }: { speaker: CastId; text: string; onDone?: () => void; tail?: 'left' | 'top' | 'none'; compact?: boolean; voice?: boolean }) {
  const [shown, setShown] = useState(0);
  const done = useRef(false);
  const member = CAST[speaker];

  useEffect(() => {
    setShown(0);
    done.current = false;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setShown(i);
      if (voice && i % 3 === 1 && text[i - 1] && /\S/.test(text[i - 1] as string)) {
        Audio.play(`voice_${speaker}_${(i * 7) % 4}` as SoundName, 0.55);
      }
      if (i >= text.length) {
        clearInterval(timer);
        if (!done.current) {
          done.current = true;
          onDone?.();
        }
      }
    }, 26);
    return () => clearInterval(timer);
    // onDone intentionally excluded: a new callback must not restart the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speaker, voice]);

  return (
    <Animated.View entering={FadeIn.duration(180)}>
      <Pressable accessibilityRole="text" accessibilityLabel={`${member.name}: ${text}`} onPress={() => setShown(text.length)}>
        <View style={[styles.bubble, compact && styles.compact, { borderColor: withAlpha(member.colors.glow, 0.45), shadowColor: member.colors.glow }]}>
          {tail === 'left' ? <View style={[styles.tailLeft, { borderRightColor: withAlpha(member.colors.glow, 0.45) }]} /> : null}
          {tail === 'top' ? <View style={[styles.tailTop, { borderBottomColor: withAlpha(member.colors.glow, 0.45) }]} /> : null}
          <AppText variant="label" color={member.colors.glow} style={{ marginBottom: 4 }}>
            {member.name}
          </AppText>
          <View>
            {/* invisible full text reserves the final size so the bubble never jumps */}
            <AppText variant={compact ? 'small' : 'body'} style={{ opacity: 0, fontFamily: fonts.bodySemi }}>
              {text}
            </AppText>
            <AppText variant={compact ? 'small' : 'body'} style={[StyleSheet.absoluteFill, { fontFamily: fonts.bodySemi }]}>
              {text.slice(0, shown)}
            </AppText>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    backgroundColor: 'rgba(14,16,32,0.92)',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 18,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
    maxWidth: 420,
  },
  compact: { paddingVertical: 10, paddingHorizontal: 14 },
  tailLeft: {
    position: 'absolute', left: -10, top: 22, width: 0, height: 0,
    borderTopWidth: 8, borderBottomWidth: 8, borderRightWidth: 10,
    borderTopColor: 'transparent', borderBottomColor: 'transparent',
  },
  tailTop: {
    position: 'absolute', top: -10, left: 40, width: 0, height: 0,
    borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 10,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
  },
});

export const BUBBLE_TEXT_COLOR = palette.text;

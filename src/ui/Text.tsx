import type { ReactNode } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { fonts, palette, type as T } from '@/theme/tokens';

type Variant = 'hero' | 'display' | 'title' | 'heading' | 'body' | 'small' | 'caption' | 'micro' | 'label' | 'mono' | 'monoBig';

const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontFamily: fonts.display, ...T.hero, letterSpacing: 1 },
  display: { fontFamily: fonts.display, ...T.display, letterSpacing: 0.5 },
  title: { fontFamily: fonts.displaySemi, ...T.title },
  heading: { fontFamily: fonts.bodyBold, ...T.heading },
  body: { fontFamily: fonts.body, ...T.body },
  small: { fontFamily: fonts.body, ...T.small },
  caption: { fontFamily: fonts.bodySemi, ...T.caption },
  micro: { fontFamily: fonts.bodyBold, ...T.micro, letterSpacing: 1.2 },
  label: { fontFamily: fonts.displaySemi, fontSize: 11, lineHeight: 14, letterSpacing: 2.4, textTransform: 'uppercase' },
  mono: { fontFamily: fonts.mono, fontSize: 15, lineHeight: 20 },
  monoBig: { fontFamily: fonts.monoBold, fontSize: 40, lineHeight: 46 },
};

export interface AppTextProps {
  variant?: Variant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  glow?: string;
}

export function AppText({ variant = 'body', color = palette.text, align, style, children, numberOfLines, glow }: AppTextProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.4}
      style={[
        VARIANTS[variant],
        { color, textAlign: align },
        glow ? { textShadowColor: glow, textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

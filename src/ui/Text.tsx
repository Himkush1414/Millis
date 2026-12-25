import type { ReactNode } from 'react';
import { Platform, Text, type StyleProp, type TextStyle } from 'react-native';
import { fonts, numeral, numeralSoft, palette, type as T } from '@/theme/tokens';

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
  label: { fontFamily: fonts.displaySemi, fontSize: 12, lineHeight: 16, letterSpacing: 1.2 },
  mono: { ...numeralSoft, fontSize: 15, lineHeight: 20 },
  monoBig: { ...numeral, fontSize: 40, lineHeight: 46 },
};

const SIGN: TextStyle = { textShadowColor: 'rgba(18,16,58,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 };

/** Two lines of about the same length: no line ever holds one lost word. Android has a setting for it, browsers a style. */
const EVEN = Platform.OS === 'web' ? ({ textWrap: 'balance' } as TextStyle) : null;

export interface AppTextProps {
  variant?: Variant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  /** Text standing directly on scenery: an ink shadow keeps it readable. */
  sign?: boolean;
}

export function AppText({ variant = 'body', color = palette.text, align, style, children, numberOfLines, sign }: AppTextProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.4}
      textBreakStrategy="balanced"
      style={[
        EVEN,
        VARIANTS[variant],
        { color, textAlign: align },
        sign ? SIGN : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

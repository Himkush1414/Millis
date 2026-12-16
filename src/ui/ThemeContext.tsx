import { createContext, useContext } from 'react';
import { tierThemes, type TierTheme } from '@/theme/tokens';

export const TierThemeContext = createContext<TierTheme>(tierThemes.warmup);
export const useTierTheme = () => useContext(TierThemeContext);

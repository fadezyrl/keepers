import {useApp} from '../context/AppContext';
import {colors} from './colors';

export function useThemeColors() {
  const {displayMode} = useApp();
  const dark = displayMode === 'dark';

  return {
    dark,
    bg: dark ? colors.black : '#F7F4EF',
    bgMuted: dark ? colors.charcoal : colors.cream,
    surface: dark ? colors.charcoal : colors.white,
    text: dark ? colors.ivory : '#121212',
    textMuted: dark ? colors.greige : colors.stone,
    border: dark ? colors.glassBorder : 'rgba(18, 18, 18, 0.12)',
    inverse: dark ? colors.ivory : colors.black,
    onInverse: dark ? colors.black : colors.ivory,
    accent: colors.orange,
    accentMuted: colors.orangeSoft,
    brandBlack: colors.black,
    brandIvory: colors.ivory,
    cream: colors.cream,
    greige: colors.greige,
    stone: colors.stone,
    white: colors.white,
    sand: colors.sand,
    charcoal: colors.charcoal,
  };
}

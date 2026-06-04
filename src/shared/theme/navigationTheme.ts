import type { Theme } from '@react-navigation/native';

import type { AppPalette, ThemeColors } from '@shared/theme/tokens';

export function buildNavigationTheme(
  palette: AppPalette,
  dark: boolean,
  themeColors?: ThemeColors,
): Theme {
  return {
    dark,
    colors: {
      primary: palette.primary,
      background: palette.background,
      card: themeColors?.tabBar ?? palette.surface,
      text: palette.text,
      border: themeColors?.tabBarBorder ?? palette.border,
      notification: palette.danger,
    },
    fonts: {
      regular: {
        fontFamily: 'System',
        fontWeight: '400',
      },
      medium: {
        fontFamily: 'System',
        fontWeight: '500',
      },
      bold: {
        fontFamily: 'System',
        fontWeight: '700',
      },
      heavy: {
        fontFamily: 'System',
        fontWeight: '800',
      },
    },
  };
}

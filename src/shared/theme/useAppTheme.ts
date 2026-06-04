import { useMemo } from 'react';

import { useIsDark, useThemeMode } from '@shared/stores/themeStore';
import {
  DARK_COLORS,
  LIGHT_COLORS,
  radius,
  shadows,
  spacing,
  toAppPalette,
  TYPOGRAPHY,
  type AppPalette,
} from '@shared/theme/tokens';
import { buildNavigationTheme } from '@shared/theme/navigationTheme';

export function useAppTheme() {
  const mode = useThemeMode();
  const isDark = useIsDark();

  const themeColors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const tokens = useMemo(
    () => ({
      colors: themeColors,
      typography: TYPOGRAPHY,
      spacing,
      radius,
      shadows,
    }),
    [themeColors],
  );

  const colors: AppPalette = useMemo(
    () => toAppPalette(themeColors),
    [themeColors],
  );

  const navigationTheme = useMemo(
    () => buildNavigationTheme(colors, isDark, themeColors),
    [colors, isDark, themeColors],
  );

  return {
    colors,
    tokens,
    isDark,
    mode,
    navigationTheme,
    /** @deprecated Use `mode` */
    preference: mode,
  };
}

export type AppThemeTokens = ReturnType<typeof useAppTheme>['tokens'];

import type { TextStyle, ViewStyle } from 'react-native';

/** Brand: forest green + lime (premium banking reference). */
const BRAND = {
  forest: '#00332C',
  forestDark: '#002A24',
  forestMuted: '#0A3D35',
  lime: '#D4E157',
  limeSoft: '#E8F0A8',
  limePressed: '#C6D44A',
  onLime: '#00332C',
} as const;

/** Dark UI canvas — near-black neutrals; green is accent only. */
const DARK_CANVAS = {
  base: '#0A0D0C',
  elevated: '#141917',
  muted: '#1C211F',
  headerTop: '#151A18',
} as const;

export const DARK_COLORS = {
  background: DARK_CANVAS.base,
  screenBackground: DARK_CANVAS.base,
  surface: DARK_CANVAS.elevated,
  surfaceElevated: DARK_CANVAS.muted,
  card: DARK_CANVAS.elevated,
  cardBorder: 'rgba(255,255,255,0.06)',
  accent: BRAND.lime,
  accentSecondary: '#7CB342',
  accentGlow: 'rgba(212,225,87,0.12)',
  headerGradientStart: DARK_CANVAS.headerTop,
  headerGradientEnd: DARK_CANVAS.base,
  heroGlow: 'rgba(0,51,44,0.22)',
  bodySheet: DARK_CANVAS.base,
  contentSurface: DARK_CANVAS.base,
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.72)',
  textMuted: 'rgba(255,255,255,0.5)',
  textOnSheet: '#FFFFFF',
  textSecondaryOnSheet: 'rgba(255,255,255,0.68)',
  textMutedOnSheet: 'rgba(255,255,255,0.42)',
  headerText: '#FFFFFF',
  headerTextMuted: 'rgba(255,255,255,0.55)',
  walletCardGradientStart: '#7A9E5A',
  walletCardGradientEnd: BRAND.forest,
  walletCardText: '#FFFFFF',
  walletCardTextMuted: 'rgba(255,255,255,0.8)',
  editPillBg: 'rgba(255,255,255,0.08)',
  editPillText: 'rgba(255,255,255,0.7)',
  notificationDot: '#FF453A',
  success: '#7CB342',
  successBg: 'rgba(124,179,66,0.18)',
  error: '#FF6B6B',
  errorBg: 'rgba(255,107,107,0.15)',
  warning: '#FFB547',
  warningBg: 'rgba(255,181,71,0.15)',
  tabBar: 'rgba(22,24,23,0.96)',
  tabBarBorder: 'rgba(255,255,255,0.06)',
  tabBarActiveCircle: '#FFFFFF',
  tabIconActive: '#FFFFFF',
  tabIconOnActiveCircle: DARK_CANVAS.base,
  tabIconInactive: 'rgba(255,255,255,0.48)',
  headerActionBg: 'rgba(255,255,255,0.08)',
  headerActionBorder: 'rgba(255,255,255,0.1)',
  headerIcon: '#FFFFFF',
  pillIcon: BRAND.onLime,
  avatarRing: 'rgba(255,255,255,0.22)',
  accentOnPrimary: BRAND.onLime,
  quickActionBg: 'rgba(255,255,255,0.04)',
  quickActionBorder: 'rgba(212,225,87,0.42)',
  quickActionIcon: 'rgba(212,225,87,0.9)',
  paymentCardBg: DARK_CANVAS.elevated,
  paymentCardBorder: 'rgba(255,255,255,0.06)',
  carouselDot: 'rgba(255,255,255,0.25)',
  carouselDotActive: '#FFFFFF',
  filterActive: '#FFFFFF',
  filterInactive: 'rgba(255,255,255,0.45)',
  walletSelectorBg: BRAND.forestDark,
  networkPillActive: BRAND.lime,
  networkPillInactive: 'transparent',
  inputBg: DARK_CANVAS.elevated,
  inputBorder: 'rgba(255,255,255,0.1)',
  inputBorderFocus: 'rgba(212,225,87,0.55)',
  inputText: '#FFFFFF',
  inputPlaceholder: 'rgba(255,255,255,0.38)',
  buttonSecondaryBg: 'rgba(255,255,255,0.06)',
  buttonSecondaryBorder: 'rgba(255,255,255,0.16)',
  buttonSecondaryText: '#FFFFFF',
  flowCanvas: DARK_CANVAS.base,
  buttonPrimaryDisabledBg: '#1C211F',
  buttonPrimaryDisabledText: 'rgba(255,255,255,0.35)',
} as const;

export const LIGHT_COLORS = {
  background: '#F8FAF5',
  screenBackground: '#F8FAF5',
  flowCanvas: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#F2F3F5',
  card: '#FFFFFF',
  cardBorder: 'rgba(0,51,44,0.06)',
  accent: BRAND.lime,
  accentSecondary: '#7CB342',
  accentGlow: 'rgba(212,225,87,0.4)',
  headerGradientStart: BRAND.limeSoft,
  headerGradientEnd: '#F8FAF5',
  bodySheet: '#FFFFFF',
  contentSurface: '#FFFFFF',
  textPrimary: '#12121A',
  textSecondary: '#6B6B7B',
  textMuted: '#9494A8',
  textOnSheet: '#12121A',
  textSecondaryOnSheet: '#5C5C6A',
  textMutedOnSheet: '#9494A8',
  headerText: '#12121A',
  headerTextMuted: '#6B6B7B',
  walletCardGradientStart: BRAND.forest,
  walletCardGradientEnd: BRAND.lime,
  walletCardText: '#FFFFFF',
  walletCardTextMuted: 'rgba(255,255,255,0.82)',
  editPillBg: 'rgba(0,0,0,0.06)',
  editPillText: '#6B6B7B',
  notificationDot: '#FF3B30',
  success: '#2E7D32',
  successBg: 'rgba(46,125,50,0.12)',
  error: '#D32F2F',
  errorBg: 'rgba(211,47,47,0.1)',
  warning: '#E65100',
  warningBg: 'rgba(230,81,0,0.1)',
  tabBar: 'rgba(45,48,46,0.9)',
  tabBarBorder: 'rgba(255,255,255,0.08)',
  tabBarActiveCircle: '#2D3230',
  tabIconActive: '#FFFFFF',
  tabIconOnActiveCircle: '#FFFFFF',
  tabIconInactive: 'rgba(255,255,255,0.55)',
  heroGlow: 'rgba(212,225,87,0.08)',
  headerActionBg: 'rgba(0,0,0,0.04)',
  headerActionBorder: 'rgba(0,0,0,0.08)',
  headerIcon: BRAND.forest,
  pillIcon: BRAND.onLime,
  avatarRing: 'rgba(0,51,44,0.12)',
  accentOnPrimary: BRAND.onLime,
  quickActionBg: '#FFFFFF',
  quickActionBorder: 'rgba(0,0,0,0.1)',
  quickActionIcon: '#3D3D48',
  paymentCardBg: '#EFEFEF',
  paymentCardBorder: 'rgba(0,0,0,0.04)',
  carouselDot: 'rgba(0,0,0,0.15)',
  carouselDotActive: BRAND.forest,
  filterActive: '#12121A',
  filterInactive: '#9494A8',
  walletSelectorBg: BRAND.forestDark,
  networkPillActive: BRAND.lime,
  networkPillInactive: 'transparent',
  inputBg: '#F7F8FA',
  inputBorder: 'rgba(0,51,44,0.1)',
  inputBorderFocus: BRAND.forest,
  inputText: '#12121A',
  inputPlaceholder: '#9494A8',
  buttonSecondaryBg: '#FFFFFF',
  buttonSecondaryBorder: 'rgba(0,51,44,0.14)',
  buttonSecondaryText: '#12121A',
  buttonPrimaryDisabledBg: '#E8E8EC',
  buttonPrimaryDisabledText: '#9494A8',
} as const;

export type ThemeColors = typeof DARK_COLORS | typeof LIGHT_COLORS;

/** @deprecated Use theme-aware colors from `useAppTheme`. */
export const COLORS = DARK_COLORS;

export type Colors = ThemeColors;

export const TYPOGRAPHY = {
  fontSizeXS: 11,
  fontSizeSM: 13,
  fontSizeMD: 15,
  fontSizeLG: 17,
  fontSizeXL: 22,
  fontSize2XL: 28,
  fontSize3XL: 36,
  fontSize4XL: 44,

  fontWeightRegular: '400',
  fontWeightMedium: '500',
  fontWeightSemibold: '600',
  fontWeightBold: '700',
  fontWeightExtrabold: '800',

  letterSpacingTight: -0.6,
  letterSpacingTitle: -0.35,
  letterSpacingCaps: 0.6,
} as const satisfies Record<string, TextStyle['fontWeight'] | number>;

export type Typography = typeof TYPOGRAPHY;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
} as const;

export type Spacing = typeof spacing;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  sheet: 40,
  full: 999,
} as const;

export type Radius = typeof radius;

/** @deprecated Prefer `radius` */
export const radii = radius;

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  cardSoft: {
    shadowColor: '#00332C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  fab: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  tabBar: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 16,
  },
  glow: {
    shadowColor: BRAND.lime,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  glowAccent: {
    shadowColor: BRAND.lime,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
} as const satisfies Record<string, ViewStyle>;

export type Shadows = typeof shadows;

export type ThemeMode = 'dark' | 'light' | 'system';

/** @deprecated Use `ThemeMode` */
export type ThemePreference = ThemeMode;

export type AppPalette = {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  primary: string;
  primaryText: string;
  danger: string;
};

export function toAppPalette(palette: ThemeColors): AppPalette {
  return {
    background: palette.screenBackground,
    surface: palette.surface,
    text: palette.textOnSheet,
    textSecondary: palette.textSecondaryOnSheet,
    border: palette.cardBorder,
    primary: palette.accent,
    primaryText: palette.accentOnPrimary,
    danger: palette.error,
  };
}

export const darkPalette: AppPalette = toAppPalette(DARK_COLORS);

export const lightPalette: AppPalette = toAppPalette(LIGHT_COLORS);

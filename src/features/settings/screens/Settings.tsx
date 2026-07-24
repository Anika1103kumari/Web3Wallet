import { useMemo, useState, type ReactNode } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SettingsStackParamList } from '@app/navigation/types';
import {
  AppText,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import type { SupportedLanguage } from '@shared/i18n';
import { FIAT_CURRENCIES, type FiatCurrency } from '@shared/portfolio/fiat';
import { useWalletStore } from '@shared/stores/walletStore';
import { useFiatCurrency, useFiatStore } from '@shared/stores/fiatStore';
import { useLanguage, useLocaleStore } from '@shared/stores/localeStore';
import { useThemeMode, useThemeStore } from '@shared/stores/themeStore';
import type { ThemeMode } from '@shared/theme/tokens';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

const APP_VERSION = '1.0.0';
const THEME_MODES: ThemeMode[] = ['dark', 'light', 'system'];

const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: SupportedLanguage;
  name: string;
}> = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'zh', name: '中文' },
  { code: 'ar', name: 'العربية' },
];

type SettingsNavigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'SettingsMain'
>;

type SettingRowProps = {
  glyph: string;
  label: string;
  onPress?: () => void;
  right?: ReactNode;
};

function SettingRow({ glyph, label, onPress, right }: SettingRowProps) {
  const { tokens } = useAppTheme();

  const content = (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="caption" color="accent" weight="bold">
            {glyph}
          </AppText>
        </View>
        <AppText variant="body" color="textOnSheet" weight="semibold">
          {label}
        </AppText>
      </View>
      {right}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.rowPressed]}>
        {content}
      </Pressable>
    );
  }

  return content;
}

export function Settings() {
  const navigation = useNavigation<SettingsNavigation>();
  const { t } = useT();
  const network = useWalletStore(state => state.network);
  const networkLabel = getChainConfig(network).label;
  const { tokens } = useAppTheme();
  const mode = useThemeMode();
  const setMode = useThemeStore(state => state.setMode);
  const language = useLanguage();
  const setLanguage = useLocaleStore(state => state.setLanguage);
  const fiat = useFiatCurrency();
  const setCurrency = useFiatStore(state => state.setCurrency);
  const insets = useSafeAreaInsets();
  const [languageSheetVisible, setLanguageSheetVisible] = useState(false);
  const [currencySheetVisible, setCurrencySheetVisible] = useState(false);

  const currentLanguageName = useMemo(
    () => LANGUAGE_OPTIONS.find(option => option.code === language)?.name ?? 'English',
    [language],
  );

  const currentFiatLabel = useMemo(() => {
    const meta = FIAT_CURRENCIES.find(item => item.code === fiat);
    return meta ? `${meta.code.toUpperCase()} (${meta.symbol})` : 'USD';
  }, [fiat]);

  const themeLabel = (themeMode: ThemeMode): string => {
    if (themeMode === 'dark') {
      return t('settings.dark');
    }
    if (themeMode === 'light') {
      return t('settings.light');
    }
    return t('settings.system');
  };

  const handleSelectLanguage = (code: SupportedLanguage) => {
    setLanguage(code);
    setLanguageSheetVisible(false);
  };

  const handleSelectCurrency = (code: FiatCurrency) => {
    setCurrency(code);
    setCurrencySheetVisible(false);
  };

  return (
    <>
      <FlowScreen
        title={t('settings.title')}
        subtitle="Appearance, wallet, and security"
        showBack={false}
        reserveTabBarSpace>
        <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
          {t('settings.appearance')}
        </AppText>
        <SurfaceCard style={styles.card}>
          <View style={styles.themeRow}>
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: tokens.colors.accentGlow },
                ]}>
                <AppText variant="caption" color="accent" weight="bold">
                  Aa
                </AppText>
              </View>
              <AppText variant="body" color="textOnSheet" weight="semibold">
                {t('settings.theme')}
              </AppText>
            </View>
          </View>
          <View
            style={[
              styles.segmentTrack,
              { backgroundColor: tokens.colors.surface },
            ]}>
            {THEME_MODES.map(themeMode => {
              const active = mode === themeMode;
              return (
                <Pressable
                  key={themeMode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setMode(themeMode)}
                  style={[
                    styles.segment,
                    active && {
                      backgroundColor: tokens.colors.accent,
                    },
                  ]}>
                  <AppText
                    variant="caption"
                    weight="bold"
                    style={{
                      color: active
                        ? tokens.colors.accentOnPrimary
                        : tokens.colors.textSecondaryOnSheet,
                    }}>
                    {themeLabel(themeMode)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />

          <SettingRow
            glyph="L"
            label={t('settings.language')}
            onPress={() => setLanguageSheetVisible(true)}
            right={
              <View style={styles.rowRight}>
                <AppText variant="bodySmall" color="textMutedOnSheet">
                  {currentLanguageName}
                </AppText>
                <AppText variant="body" color="textMutedOnSheet">
                  ›
                </AppText>
              </View>
            }
          />

          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />

          <SettingRow
            glyph="$"
            label={t('settings.currency')}
            onPress={() => setCurrencySheetVisible(true)}
            right={
              <View style={styles.rowRight}>
                <AppText variant="bodySmall" color="textMutedOnSheet">
                  {currentFiatLabel}
                </AppText>
                <AppText variant="body" color="textMutedOnSheet">
                  ›
                </AppText>
              </View>
            }
          />
        </SurfaceCard>

        <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
          {t('settings.wallet')}
        </AppText>
        <SurfaceCard style={styles.card}>
          <SettingRow
            glyph="N"
            label={t('settings.network')}
            right={
              <View
                style={[
                  styles.networkPill,
                  { backgroundColor: tokens.colors.accentGlow },
                ]}>
                <AppText variant="caption" color="accent" weight="bold">
                  {networkLabel}
                </AppText>
              </View>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="S"
            label={t('settings.security')}
            onPress={() => navigation.navigate('Security')}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="A"
            label={t('settings.accounts')}
            onPress={() => navigation.navigate('Accounts')}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="WC"
            label="WalletConnect"
            onPress={() => navigation.navigate('WalletConnect')}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="+"
            label={t('tokens.import')}
            onPress={() => navigation.navigate('ImportToken', undefined)}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="T"
            label={t('tokens.manage')}
            onPress={() => navigation.navigate('ManageTokens')}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="#"
            label={t('nfts.title')}
            onPress={() =>
              navigation.getParent()?.navigate('Home', { screen: 'NftGallery' })
            }
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SettingRow
            glyph="NF"
            label={t('nfts.import')}
            onPress={() => navigation.navigate('ImportNft', undefined)}
            right={
              <AppText variant="body" color="textMutedOnSheet">
                ›
              </AppText>
            }
          />
        </SurfaceCard>

        <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
          {t('settings.about')}
        </AppText>
        <SurfaceCard style={styles.card}>
          <SettingRow
            glyph="i"
            label={t('settings.version')}
            right={
              <AppText variant="bodySmall" color="textMutedOnSheet">
                {APP_VERSION}
              </AppText>
            }
          />
        </SurfaceCard>
      </FlowScreen>

      <Modal
        visible={languageSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLanguageSheetVisible(false)}>
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setLanguageSheetVisible(false)}>
          <View
            style={[
              styles.sheetPanel,
              {
                backgroundColor: tokens.colors.surfaceElevated,
                borderColor: tokens.colors.cardBorder,
                paddingBottom: insets.bottom + 16,
              },
              tokens.shadows.cardSoft,
            ]}
            onStartShouldSetResponder={() => true}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: tokens.colors.cardBorder },
              ]}
            />
            <AppText
              variant="body"
              color="textOnSheet"
              weight="bold"
              style={styles.sheetTitle}>
              {t('settings.language')}
            </AppText>

            {LANGUAGE_OPTIONS.map(option => {
              const active = language === option.code;
              return (
                <Pressable
                  key={option.code}
                  accessibilityRole="button"
                  onPress={() => handleSelectLanguage(option.code)}
                  style={[
                    styles.sheetRow,
                    {
                      borderBottomColor: tokens.colors.cardBorder,
                      backgroundColor: active
                        ? tokens.colors.accentGlow
                        : 'transparent',
                    },
                  ]}>
                  <AppText variant="body" color="textOnSheet" weight="semibold">
                    {option.name}
                  </AppText>
                  {active ? (
                    <AppText variant="body" color="accent" weight="bold">
                      ✓
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={currencySheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCurrencySheetVisible(false)}>
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setCurrencySheetVisible(false)}>
          <View
            style={[
              styles.sheetPanel,
              {
                backgroundColor: tokens.colors.surfaceElevated,
                borderColor: tokens.colors.cardBorder,
                paddingBottom: insets.bottom + 16,
              },
              tokens.shadows.cardSoft,
            ]}
            onStartShouldSetResponder={() => true}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: tokens.colors.cardBorder },
              ]}
            />
            <AppText
              variant="body"
              color="textOnSheet"
              weight="bold"
              style={styles.sheetTitle}>
              {t('settings.selectCurrency')}
            </AppText>

            {FIAT_CURRENCIES.map(option => {
              const active = fiat === option.code;
              return (
                <Pressable
                  key={option.code}
                  accessibilityRole="button"
                  onPress={() => handleSelectCurrency(option.code)}
                  style={[
                    styles.sheetRow,
                    {
                      borderBottomColor: tokens.colors.cardBorder,
                      backgroundColor: active
                        ? tokens.colors.accentGlow
                        : 'transparent',
                    },
                  ]}>
                  <View>
                    <AppText variant="body" color="textOnSheet" weight="semibold">
                      {option.label}
                    </AppText>
                    <AppText variant="caption" color="textMutedOnSheet">
                      {option.code.toUpperCase()} · {option.symbol}
                    </AppText>
                  </View>
                  {active ? (
                    <AppText variant="body" color="accent" weight="bold">
                      ✓
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  card: {
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  themeRow: {
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowPressed: {
    opacity: 0.88,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xs,
  },
  networkPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheetPanel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    marginBottom: 12,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
  },
});

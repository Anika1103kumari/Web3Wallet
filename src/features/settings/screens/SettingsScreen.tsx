import { useMemo, useState, type ReactNode } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';

import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import type { SettingsStackParamList } from '@app/navigation/types';
import { getChainConfig } from '@shared/chains/config';
import type { SupportedLanguage } from '@shared/i18n';
import { useWalletStore } from '@shared/stores/walletStore';
import { useLanguage, useLocaleStore } from '@shared/stores/localeStore';
import { useThemeMode, useThemeStore } from '@shared/stores/themeStore';
import type { ThemeMode } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

const APP_VERSION = '1.0.0';

const THEME_MODES: ThemeMode[] = ['dark', 'light', 'system'];

const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: SupportedLanguage;
  flag: string;
  name: string;
}> = [
  { code: 'en', flag: '🇺🇸', name: 'English' },
  { code: 'es', flag: '🇪🇸', name: 'Español' },
  { code: 'fr', flag: '🇫🇷', name: 'Français' },
  { code: 'hi', flag: '🇮🇳', name: 'हिन्दी' },
  { code: 'zh', flag: '🇨🇳', name: '中文' },
  { code: 'ar', flag: '🇸🇦', name: 'العربية' },
];

type SettingRowProps = {
  icon: string;
  label: string;
  onPress?: () => void;
  right?: ReactNode;
  themedStyles: ReturnType<typeof createThemedStyles>;
};

function SettingRow({ icon, label, onPress, right, themedStyles }: SettingRowProps) {
  const content = (
    <View style={[styles.row, themedStyles.row]}>
      <View style={styles.rowLeft}>
        <View style={[styles.iconCircle, themedStyles.iconCircle]}>
          <Text style={styles.rowIcon}>{icon}</Text>
        </View>
        <AppText variant="body" color="textOnSheet">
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

function createThemedStyles(tokens: ReturnType<typeof useAppTheme>['tokens']) {
  return StyleSheet.create({
    root: {
      backgroundColor: tokens.colors.screenBackground,
    },
    scrollContent: {
      backgroundColor: tokens.colors.screenBackground,
    },
    header: {
      paddingTop: 8,
      paddingHorizontal: 20,
      paddingBottom: 8,
    },
    sectionHeader: {
      marginTop: 24,
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    row: {
      height: 60,
      backgroundColor: tokens.colors.surface,
      borderRadius: tokens.radius.lg,
      marginBottom: 2,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: tokens.colors.cardBorder,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    iconCircle: {
      backgroundColor: tokens.colors.surfaceElevated,
    },
    themeRow: {
      height: 60,
      backgroundColor: tokens.colors.surface,
      borderRadius: tokens.radius.lg,
      marginBottom: 2,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: tokens.colors.cardBorder,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    segmentTrack: {
      flexDirection: 'row',
      backgroundColor: tokens.colors.surfaceElevated,
      borderRadius: tokens.radius.full,
      padding: 2,
    },
    segmentActive: {
      backgroundColor: tokens.colors.accent,
      borderRadius: tokens.radius.full,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    segmentInactive: {
      borderRadius: tokens.radius.full,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    segmentActiveLabel: {
      color: tokens.colors.textOnSheet,
    },
    segmentInactiveLabel: {
      color: tokens.colors.textSecondary,
    },
    networkPill: {
      backgroundColor: tokens.colors.warningBg,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: tokens.radius.full,
    },
    networkPillText: {
      color: tokens.colors.warning,
    },
    sheetBackdrop: {
      backgroundColor: 'rgba(0,0,0,0.55)',
    },
    sheetPanel: {
      backgroundColor: tokens.colors.surface,
      borderTopLeftRadius: tokens.radius.xl,
      borderTopRightRadius: tokens.radius.xl,
      borderWidth: 1,
      borderColor: tokens.colors.cardBorder,
    },
    sheetRow: {
      borderBottomWidth: 1,
      borderBottomColor: tokens.colors.cardBorder,
    },
    sheetRowActive: {
      backgroundColor: tokens.colors.surfaceElevated,
    },
  });
}

type SettingsNavigation = NativeStackNavigationProp<SettingsStackParamList, 'SettingsMain'>;

export function SettingsScreen() {
  const navigation = useNavigation<SettingsNavigation>();
  const { t } = useT();
  const network = useWalletStore(state => state.network);
  const networkLabel = getChainConfig(network).label;
  const { tokens } = useAppTheme();
  const mode = useThemeMode();
  const setMode = useThemeStore(state => state.setMode);
  const language = useLanguage();
  const setLanguage = useLocaleStore(state => state.setLanguage);
  const insets = useSafeAreaInsets();

  const [languageSheetVisible, setLanguageSheetVisible] = useState(false);

  const themedStyles = useMemo(() => createThemedStyles(tokens), [tokens]);

  const currentLanguageName =
    LANGUAGE_OPTIONS.find(option => option.code === language)?.name ?? 'English';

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

  return (
    <SafeInsetsView style={[styles.root, themedStyles.root]} edges={['top', 'left', 'right']}>
      <View style={themedStyles.header}>
        <AppText variant="h2" color="textOnSheet">
          {t('settings.title')}
        </AppText>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, themedStyles.scrollContent]}
        showsVerticalScrollIndicator={false}>
        <AppText variant="caption" color="textMuted" style={themedStyles.sectionHeader}>
          {t('settings.appearance')}
        </AppText>

        <View style={[styles.themeRow, themedStyles.themeRow]}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, themedStyles.iconCircle]}>
              <Text style={styles.rowIcon}>🎨</Text>
            </View>
            <AppText variant="body" color="textOnSheet">
              {t('settings.theme')}
            </AppText>
          </View>

          <View style={themedStyles.segmentTrack}>
            {THEME_MODES.map(themeMode => {
              const active = mode === themeMode;
              return (
                <Pressable
                  key={themeMode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setMode(themeMode)}
                  style={active ? themedStyles.segmentActive : themedStyles.segmentInactive}>
                  <Text
                    style={[
                      styles.segmentLabel,
                      active
                        ? themedStyles.segmentActiveLabel
                        : themedStyles.segmentInactiveLabel,
                    ]}>
                    {themeLabel(themeMode)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <SettingRow
          icon="🌐"
          label={t('settings.language')}
          onPress={() => setLanguageSheetVisible(true)}
          themedStyles={themedStyles}
          right={
            <View style={styles.rowRight}>
              <AppText variant="bodySmall" color="textSecondary">
                {currentLanguageName}
              </AppText>
              <AppText variant="body" color="textMuted">
                ›
              </AppText>
            </View>
          }
        />

        <AppText variant="caption" color="textMuted" style={themedStyles.sectionHeader}>
          {t('settings.wallet')}
        </AppText>

        <SettingRow
          icon="🌐"
          label={t('settings.network')}
          themedStyles={themedStyles}
          right={
            <View style={[themedStyles.networkPill, styles.networkPill]}>
              <AppText
                variant="caption"
                weight="semibold"
                style={themedStyles.networkPillText}>
                {networkLabel}
              </AppText>
            </View>
          }
        />

        <SettingRow
          icon="🔒"
          label={t('settings.security')}
          onPress={() => navigation.navigate('Security')}
          themedStyles={themedStyles}
          right={
            <AppText variant="body" color="textMuted">
              ›
            </AppText>
          }
        />

        <SettingRow
          icon="👛"
          label={t('settings.accounts')}
          onPress={() => navigation.navigate('Accounts')}
          themedStyles={themedStyles}
          right={
            <AppText variant="body" color="textMuted">
              ›
            </AppText>
          }
        />

        <AppText variant="caption" color="textMuted" style={themedStyles.sectionHeader}>
          {t('settings.about')}
        </AppText>

        <SettingRow
          icon="ℹ️"
          label={t('settings.version')}
          themedStyles={themedStyles}
          right={
            <AppText variant="bodySmall" color="textMuted">
              {APP_VERSION}
            </AppText>
          }
        />
      </ScrollView>

      <Modal
        visible={languageSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLanguageSheetVisible(false)}>
        <Pressable
          style={[styles.sheetBackdrop, themedStyles.sheetBackdrop]}
          onPress={() => setLanguageSheetVisible(false)}>
          <View
            style={[
              styles.sheetPanel,
              themedStyles.sheetPanel,
              { paddingBottom: insets.bottom + 16 },
            ]}>
            <View style={styles.sheetHandle} />
            <AppText variant="body" color="textOnSheet" weight="bold" style={styles.sheetTitle}>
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
                    themedStyles.sheetRow,
                    active && themedStyles.sheetRowActive,
                  ]}>
                  <View style={styles.sheetRowLeft}>
                    <Text style={styles.sheetFlag}>{option.flag}</Text>
                    <AppText variant="body" color="textOnSheet">
                      {option.name}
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
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  row: {},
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
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIcon: {
    fontSize: 18,
  },
  rowPressed: {
    opacity: 0.88,
  },
  themeRow: {},
  segmentLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  networkPill: {},
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetPanel: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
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
    paddingHorizontal: 4,
  },
  sheetRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetFlag: {
    fontSize: 22,
  },
});

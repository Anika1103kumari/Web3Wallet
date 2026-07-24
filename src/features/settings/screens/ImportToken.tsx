import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { isAddress } from 'viem';

import type { SettingsStackParamList } from '@app/navigation/types';
import { useValidateToken } from '@features/wallet/hooks/useValidateToken';
import { queryKeys } from '@shared/api/queryKeys';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useTokensStore } from '@shared/stores/tokensStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<SettingsStackParamList, 'ImportToken'>;
type Route = RouteProp<SettingsStackParamList, 'ImportToken'>;

const DEBOUNCE_MS = 500;

const STEPS = [
  'Paste the token contract address for this network',
  'We verify name, symbol, and decimals on-chain',
  'Add it — the token appears on your Home list',
];

export function ImportToken() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const openedFromHome = route.params?.openedFromHome === true;
  const { t } = useT();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const active = useActiveAccount();
  const importToken = useTokensStore(state => state.importToken);
  const cacheMetadata = useTokensStore(state => state.cacheMetadata);

  const [addressInput, setAddressInput] = useState('');
  const [debouncedAddress, setDebouncedAddress] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAddress(addressInput.trim());
      setLogoFailed(false);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [addressInput]);

  const { metadata, isValidating, error, isSuccess } = useValidateToken(
    debouncedAddress,
    network,
    debouncedAddress.length > 0,
  );

  const networkLabel = getChainConfig(network).label;
  const canImport = Boolean(metadata) && isSuccess && !isValidating && !isImporting;

  const showAddressError =
    debouncedAddress.length > 0 &&
    !isValidating &&
    (Boolean(error) || (isAddress(debouncedAddress) && !isSuccess && !metadata));

  /** Return to Home when opened from Home; otherwise pop within Settings. */
  const leaveImportToken = useCallback(() => {
    if (openedFromHome) {
      navigation.getParent()?.navigate('Home', { screen: 'HomeMain' });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, openedFromHome]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        leaveImportToken();
        return true;
      });
      return () => sub.remove();
    }, [leaveImportToken]),
  );

  const handleImport = async () => {
    if (!metadata) {
      return;
    }

    setIsImporting(true);
    try {
      const result = importToken(metadata);
      if (!result.ok) {
        Alert.alert(t('common.error'), result.error);
        return;
      }

      cacheMetadata(metadata);

      if (active?.address) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.tokenBalances(active.address, network),
        });
      }

      leaveImportToken();
    } catch {
      Alert.alert(t('common.error'), t('tokens.importFailed'));
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <FlowScreen
      title={t('tokens.import')}
      subtitle={t('tokens.importSubtitle', { network: networkLabel })}
      onBack={leaveImportToken}
      headerExtra={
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
      footer={
        <>
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            {metadata
              ? t('tokens.importFooterReady', { symbol: metadata.symbol })
              : t('tokens.importFooterIdle')}
          </AppText>
          <Button
            variant="primary"
            label={t('tokens.importConfirm')}
            onPress={() => void handleImport()}
            disabled={!canImport}
            loading={isImporting}
          />
        </>
      }
      bottomSlot={
        <SurfaceCard style={styles.tipsCard}>
          <AppText variant="label" color="textOnSheet" weight="bold">
            {t('tokens.howItWorks')}
          </AppText>
          {STEPS.map((step, i) => (
            <View key={step} style={styles.stepRow}>
              <View
                style={[
                  styles.stepNum,
                  { backgroundColor: tokens.colors.accentGlow },
                ]}>
                <AppText variant="caption" color="accent" weight="bold">
                  {i + 1}
                </AppText>
              </View>
              <AppText
                variant="bodySmall"
                color="textSecondaryOnSheet"
                style={styles.stepText}>
                {step}
              </AppText>
            </View>
          ))}
        </SurfaceCard>
      }>
      <SurfaceCard style={styles.heroCard}>
        <View
          style={[
            styles.heroIcon,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="h3" color="accent" weight="bold">
            ◈
          </AppText>
        </View>
        <View style={styles.heroCopy}>
          <AppText variant="body" color="textOnSheet" weight="bold">
            {t('tokens.importHeroTitle')}
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet">
            {t('tokens.importDescription', { network: networkLabel })}
          </AppText>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.formCard}>
        <TextField
          label={t('tokens.contractAddress')}
          placeholder="0x…"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          value={addressInput}
          valid={Boolean(metadata) && isSuccess}
          error={showAddressError ? error ?? t('tokens.invalidContract') : undefined}
          hint={
            isValidating
              ? t('tokens.validating')
              : t('tokens.contractHint')
          }
          containerStyle={styles.fieldInCard}
          onChangeText={setAddressInput}
          rightSlot={
            isValidating ? (
              <ActivityIndicator color={tokens.colors.accent} />
            ) : metadata && isSuccess ? (
              <AppText variant="label" color="success" weight="bold">
                ✓
              </AppText>
            ) : null
          }
        />
      </SurfaceCard>

      {metadata && isSuccess ? (
        <Animated.View entering={FadeInDown.duration(320)}>
          <SurfaceCard style={styles.previewCard}>
            <View style={styles.previewBadgeRow}>
              <View
                style={[
                  styles.verifiedPill,
                  { backgroundColor: tokens.colors.successBg },
                ]}>
                <AppText variant="caption" color="success" weight="bold">
                  {t('tokens.verified')}
                </AppText>
              </View>
            </View>

            <View style={styles.previewHeader}>
              {metadata.logoUri && !logoFailed ? (
                <Image
                  source={{ uri: metadata.logoUri }}
                  style={styles.logo}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <View
                  style={[
                    styles.logoFallback,
                    { backgroundColor: tokens.colors.accentGlow },
                  ]}>
                  <AppText variant="body" color="accent" weight="bold">
                    {metadata.symbol.slice(0, 2).toUpperCase()}
                  </AppText>
                </View>
              )}
              <View style={styles.previewText}>
                <AppText variant="h3" color="textOnSheet" weight="bold">
                  {metadata.symbol}
                </AppText>
                <AppText variant="caption" color="textMutedOnSheet" numberOfLines={1}>
                  {metadata.name}
                </AppText>
              </View>
            </View>

            <View
              style={[styles.metaDivider, { backgroundColor: tokens.colors.cardBorder }]}
            />

            <MetaRow label={t('tokens.decimals')} value={String(metadata.decimals)} />
            <MetaRow label={t('tokens.network')} value={networkLabel} />
            <MetaRow
              label={t('tokens.contract')}
              value={`${metadata.address.slice(0, 8)}…${metadata.address.slice(-6)}`}
              mono
            />
          </SurfaceCard>
        </Animated.View>
      ) : null}
    </FlowScreen>
  );
}

function MetaRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View style={styles.metaRow}>
      <AppText variant="caption" color="textMutedOnSheet">
        {label}
      </AppText>
      <AppText
        variant="caption"
        color="textOnSheet"
        weight="semibold"
        mono={mono}
        numberOfLines={1}
        style={styles.metaValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  networkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroCard: {
    marginBottom: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  formCard: {
    marginBottom: spacing.base,
  },
  fieldInCard: {
    marginBottom: 0,
  },
  previewCard: {
    marginBottom: spacing.base,
    gap: spacing.md,
  },
  previewBadgeRow: {
    flexDirection: 'row',
  },
  verifiedPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
  },
  logoFallback: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    flex: 1,
    gap: 2,
  },
  metaDivider: {
    height: StyleSheet.hairlineWidth,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  metaValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  tipsCard: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    paddingTop: 2,
  },
});

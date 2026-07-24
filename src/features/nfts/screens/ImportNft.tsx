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
import { isAddress } from 'viem';

import type { SettingsStackParamList } from '@app/navigation/types';
import { useValidateNft } from '@features/nfts/hooks/useValidateNft';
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
import { useNftsStore } from '@shared/stores/nftsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<SettingsStackParamList, 'ImportNft'>;
type Route = RouteProp<SettingsStackParamList, 'ImportNft'>;

const DEBOUNCE_MS = 500;

export function ImportNft() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const openedFromHome = route.params?.openedFromHome === true;
  const { t } = useT();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const active = useActiveAccount();
  const importNft = useNftsStore(state => state.importNft);
  const cacheNft = useNftsStore(state => state.cacheNft);

  const [contractInput, setContractInput] = useState('');
  const [tokenIdInput, setTokenIdInput] = useState('');
  const [debouncedContract, setDebouncedContract] = useState('');
  const [debouncedTokenId, setDebouncedTokenId] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedContract(contractInput.trim());
      setDebouncedTokenId(tokenIdInput.trim());
      setLogoFailed(false);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [contractInput, tokenIdInput]);

  const { nft, isValidating, error, isSuccess } = useValidateNft(
    debouncedContract,
    debouncedTokenId,
    network,
    debouncedContract.length > 0 && debouncedTokenId.length > 0,
  );

  const networkLabel = getChainConfig(network).label;
  const canImport = Boolean(nft) && isSuccess && !isValidating && !isImporting;

  const leave = useCallback(() => {
    if (openedFromHome) {
      navigation.getParent()?.navigate('Home', { screen: 'NftGallery' });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, openedFromHome]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => sub.remove();
    }, [leave]),
  );

  const handleImport = async () => {
    if (!nft) {
      return;
    }
    setIsImporting(true);
    try {
      const result = importNft(nft);
      if (!result.ok) {
        Alert.alert(t('common.error'), result.error);
        return;
      }
      cacheNft(nft);
      if (active?.address) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.nfts(active.address, network),
        });
      }
      leave();
    } catch {
      Alert.alert(t('common.error'), t('nfts.importFailed'));
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <FlowScreen
      title={t('nfts.import')}
      subtitle={t('nfts.importSubtitle', { network: networkLabel })}
      onBack={leave}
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
        <Button
          label={t('nfts.importConfirm')}
          variant="primary"
          loading={isImporting}
          disabled={!canImport}
          onPress={() => void handleImport()}
        />
      }>
      <SurfaceCard style={styles.card}>
        <TextField
          label={t('nfts.contract')}
          placeholder="0x…"
          autoCapitalize="none"
          autoCorrect={false}
          value={contractInput}
          onChangeText={setContractInput}
          error={
            debouncedContract.length > 0 && !isAddress(debouncedContract)
              ? t('nfts.invalidContract')
              : undefined
          }
        />
        <TextField
          label={t('nfts.tokenId')}
          placeholder="1"
          keyboardType="number-pad"
          value={tokenIdInput}
          onChangeText={setTokenIdInput}
        />
        <AppText variant="caption" color="textMutedOnSheet">
          {t('nfts.importHintOwnership')}
        </AppText>
      </SurfaceCard>

      {isValidating ? (
        <SurfaceCard style={styles.preview}>
          <ActivityIndicator color={tokens.colors.accent} />
          <AppText variant="caption" color="textMuted" align="center">
            {t('nfts.validating')}
          </AppText>
        </SurfaceCard>
      ) : null}

      {error && !isValidating ? (
        <SurfaceCard style={styles.preview}>
          <AppText variant="bodySmall" color="error" align="center">
            {error}
          </AppText>
        </SurfaceCard>
      ) : null}

      {nft && !isValidating ? (
        <SurfaceCard style={styles.preview}>
          {nft.imageUrl && !logoFailed ? (
            <Image
              source={{ uri: nft.imageUrl }}
              style={styles.previewImage}
              onError={() => setLogoFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View
              style={[
                styles.previewImage,
                styles.previewFallback,
                { backgroundColor: tokens.colors.accentGlow },
              ]}>
              <AppText variant="label" color="accent" weight="bold">
                NFT
              </AppText>
            </View>
          )}
          <AppText variant="body" weight="bold" color="textOnSheet" align="center">
            {nft.name}
          </AppText>
          <AppText variant="caption" color="textMuted" align="center">
            {nft.collectionName} · {nft.tokenType}
          </AppText>
          <AppText variant="caption" color="success" align="center" weight="semibold">
            {t('nfts.verified')}
          </AppText>
        </SurfaceCard>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  networkPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  card: {
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  preview: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  previewImage: {
    width: 160,
    height: 160,
    borderRadius: 16,
  },
  previewFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

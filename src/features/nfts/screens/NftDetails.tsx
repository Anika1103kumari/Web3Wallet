import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';

import type { HomeStackParamList } from '@app/navigation/types';
import { fetchNftMetadata } from '@shared/api/nfts';
import { queryKeys } from '@shared/api/queryKeys';
import {
  AppText,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import { nftStorageKey } from '@shared/nfts/types';
import { useNftsStore } from '@shared/stores/nftsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'NftDetails'>;

export function NftDetails() {
  const route = useRoute<Route>();
  const { t } = useT();
  const { tokens } = useAppTheme();
  const network = useWalletStore(state => state.network);
  const chain = getChainConfig(network);
  const { contractAddress, tokenId } = route.params;
  const cacheKey = nftStorageKey(network, contractAddress, tokenId);
  const cached = useNftsStore(state => state.metadataCache[cacheKey]);
  const custom = useNftsStore(state => state.customNfts[cacheKey]);
  const cacheNft = useNftsStore(state => state.cacheNft);
  const [imageFailed, setImageFailed] = useState(false);

  const { data, isLoading, isFetching, refetch, isError } = useQuery({
    queryKey: queryKeys.nftMetadata(network, contractAddress, tokenId),
    queryFn: async () => {
      const nft = await fetchNftMetadata({
        network,
        contractAddress,
        tokenId,
        tokenType: cached?.tokenType ?? custom?.tokenType,
      });
      cacheNft(nft);
      return nft;
    },
    initialData: cached ?? custom,
    staleTime: 60_000,
  });

  const nft = data ?? cached ?? custom ?? null;

  const explorerUrl = useMemo(() => {
    // Best-effort: most explorers use /nft/contract/tokenId or token page
    const base = chain.explorerTxUrl.replace(/\/tx\/?$/, '');
    return `${base}/nft/${contractAddress}/${tokenId}`;
  }, [chain.explorerTxUrl, contractAddress, tokenId]);

  return (
    <FlowScreen
      title={nft?.name ?? t('nfts.details')}
      subtitle={nft?.collectionName ?? chain.label}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>
        <SurfaceCard style={styles.mediaCard}>
          {nft?.imageUrl && !imageFailed ? (
            <Image
              source={{ uri: nft.imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View
              style={[
                styles.image,
                styles.imageFallback,
                { backgroundColor: tokens.colors.accentGlow },
              ]}>
              {isLoading ? (
                <ActivityIndicator color={tokens.colors.accent} />
              ) : (
                <AppText variant="h3" color="accent" weight="bold">
                  NFT
                </AppText>
              )}
            </View>
          )}
        </SurfaceCard>

        {isError && !nft ? (
          <Pressable onPress={() => void refetch()}>
            <SurfaceCard>
              <AppText variant="bodySmall" color="error" align="center">
                {t('nfts.loadError')}
              </AppText>
              <AppText variant="caption" color="accent" align="center">
                {t('common.refresh')}
              </AppText>
            </SurfaceCard>
          </Pressable>
        ) : null}

        <SurfaceCard style={styles.metaCard}>
          <MetaRow label={t('nfts.name')} value={nft?.name ?? '—'} />
          <MetaRow
            label={t('nfts.collection')}
            value={nft?.collectionName ?? '—'}
          />
          <MetaRow label={t('nfts.tokenId')} value={tokenId} />
          <MetaRow
            label={t('nfts.standard')}
            value={nft?.tokenType ?? '—'}
          />
          {nft?.tokenType === 'ERC1155' ? (
            <MetaRow label={t('nfts.balance')} value={nft.balance} />
          ) : null}
          <MetaRow
            label={t('nfts.contract')}
            value={`${contractAddress.slice(0, 8)}…${contractAddress.slice(-6)}`}
            mono
          />
          <MetaRow label={t('nfts.network')} value={chain.label} />
          {isFetching ? (
            <AppText variant="caption" color="textMuted">
              {t('nfts.updating')}
            </AppText>
          ) : null}
        </SurfaceCard>

        {nft?.description ? (
          <SurfaceCard>
            <AppText variant="caption" color="textMuted" weight="semibold">
              {t('nfts.description')}
            </AppText>
            <AppText variant="bodySmall" color="textOnSheet" style={styles.desc}>
              {nft.description}
            </AppText>
          </SurfaceCard>
        ) : null}

        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(explorerUrl)}
          style={[
            styles.explorerBtn,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="bodySmall" color="accent" weight="bold" align="center">
            {t('nfts.viewExplorer')}
          </AppText>
        </Pressable>
      </ScrollView>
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
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText
        variant="bodySmall"
        color="textOnSheet"
        weight="semibold"
        mono={mono}
        align="right"
        style={styles.metaValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: spacing.base,
    paddingBottom: 32,
  },
  mediaCard: {
    padding: 0,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaCard: {
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  metaValue: {
    flex: 1,
  },
  desc: {
    marginTop: 8,
    lineHeight: 20,
  },
  explorerBtn: {
    paddingVertical: 14,
    borderRadius: 14,
  },
});

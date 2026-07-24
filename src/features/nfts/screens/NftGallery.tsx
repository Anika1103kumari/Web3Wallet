import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@app/navigation/types';
import { useNfts } from '@features/nfts/hooks/useNfts';
import {
  AppText,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import type { NftCollectionGroup, NftItem } from '@shared/nfts/types';
import { useNftsStore } from '@shared/stores/nftsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<HomeStackParamList, 'NftGallery'>;

function NftThumb({ item }: { item: NftItem }) {
  const { tokens } = useAppTheme();
  const [failed, setFailed] = useState(false);

  if (item.imageUrl && !failed) {
    return (
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.thumb}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  }

  return (
    <View
      style={[
        styles.thumb,
        styles.thumbFallback,
        { backgroundColor: tokens.colors.accentGlow },
      ]}>
      <AppText variant="caption" color="accent" weight="bold">
        NFT
      </AppText>
    </View>
  );
}

function CollectionSection({
  group,
  onPressItem,
  onLongPressItem,
}: {
  group: NftCollectionGroup;
  onPressItem: (item: NftItem) => void;
  onLongPressItem: (item: NftItem) => void;
}) {
  const { tokens } = useAppTheme();

  return (
    <View style={styles.collection}>
      <View style={styles.collectionHeader}>
        <View style={styles.collectionTitle}>
          <AppText variant="body" weight="bold" color="textOnSheet">
            {group.name}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {group.tokenType}
            {group.symbol ? ` · ${group.symbol}` : ''} · {group.items.length}
          </AppText>
        </View>
      </View>
      <View style={styles.grid}>
        {group.items.map(item => (
          <Pressable
            key={`${item.contractAddress}:${item.tokenId}`}
            accessibilityRole="button"
            onPress={() => onPressItem(item)}
            onLongPress={() => onLongPressItem(item)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: tokens.colors.surface,
                borderColor: tokens.colors.cardBorder,
                opacity: pressed ? 0.9 : 1,
              },
              tokens.shadows.cardSoft,
            ]}>
            <NftThumb item={item} />
            <AppText
              variant="caption"
              weight="semibold"
              color="textOnSheet"
              numberOfLines={1}
              style={styles.cardTitle}>
              {item.name}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              #{item.tokenId}
              {item.tokenType === 'ERC1155' ? ` ×${item.balance}` : ''}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function NftGallery() {
  const navigation = useNavigation<Navigation>();
  const { t } = useT();
  const { tokens } = useAppTheme();
  const insets = useSafeAreaInsets();
  const network = useWalletStore(state => state.network);
  const networkLabel = getChainConfig(network).label;
  const hideNft = useNftsStore(state => state.hideNft);
  const removeCustomNft = useNftsStore(state => state.removeCustomNft);
  const { collections, nfts, isLoading, isError, refetch, isFetching } =
    useNfts();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const openDetails = (item: NftItem) => {
    navigation.navigate('NftDetails', {
      contractAddress: item.contractAddress,
      tokenId: item.tokenId,
    });
  };

  const openImport = () => {
    navigation.getParent()?.navigate('Settings', {
      screen: 'ImportNft',
      params: { openedFromHome: true },
    });
  };

  const onLongPress = (item: NftItem) => {
    const buttons: Array<{
      text: string;
      style?: 'cancel' | 'destructive' | 'default';
      onPress?: () => void;
    }> = [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('nfts.hide'),
        onPress: () =>
          hideNft(item.network, item.contractAddress, item.tokenId),
      },
    ];
    if (item.source === 'custom') {
      buttons.push({
        text: t('nfts.remove'),
        style: 'destructive',
        onPress: () =>
          removeCustomNft(item.network, item.contractAddress, item.tokenId),
      });
    }
    Alert.alert(item.name, item.collectionName, buttons);
  };

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeader}>
        <AppText variant="caption" color="textMutedOnSheet">
          {t('nfts.gallerySubtitle', { network: networkLabel, count: nfts.length })}
        </AppText>
        {isFetching && !refreshing ? (
          <AppText variant="caption" color="accent">
            {t('nfts.updating')}
          </AppText>
        ) : null}
      </View>
    ),
    [networkLabel, nfts.length, t, isFetching, refreshing],
  );

  return (
    <FlowScreen
      title={t('nfts.title')}
      subtitle={networkLabel}
      scroll={false}
      headerExtra={
        <Pressable
          accessibilityRole="button"
          onPress={openImport}
          style={[
            styles.importPill,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="caption" color="accent" weight="bold">
            + {t('nfts.import')}
          </AppText>
        </Pressable>
      }>
      {isLoading ? (
        <SurfaceCard style={styles.stateCard}>
          <ActivityIndicator color={tokens.colors.accent} />
          <AppText variant="caption" color="textMuted" align="center">
            {t('nfts.loading')}
          </AppText>
        </SurfaceCard>
      ) : isError ? (
        <Pressable onPress={() => void refetch()}>
          <SurfaceCard style={styles.stateCard}>
            <AppText variant="bodySmall" color="error" align="center">
              {t('nfts.loadError')}
            </AppText>
            <AppText variant="caption" color="accent" align="center">
              {t('common.refresh')}
            </AppText>
          </SurfaceCard>
        </Pressable>
      ) : (
        <FlatList
          data={collections}
          keyExtractor={item => item.contractAddress}
          ListHeaderComponent={listHeader}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 24,
            gap: spacing.base,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void onRefresh()}
              tintColor={tokens.colors.accent}
              colors={[tokens.colors.accent]}
            />
          }
          ListEmptyComponent={
            <SurfaceCard style={styles.stateCard}>
              <AppText variant="bodySmall" color="textMuted" align="center">
                {t('nfts.empty')}
              </AppText>
              <Pressable onPress={openImport} hitSlop={8}>
                <AppText
                  variant="caption"
                  color="accent"
                  align="center"
                  weight="semibold">
                  {t('nfts.importHint')}
                </AppText>
              </Pressable>
            </SurfaceCard>
          }
          renderItem={({ item }) => (
            <CollectionSection
              group={item}
              onPressItem={openDetails}
              onLongPressItem={onLongPress}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  importPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  listHeader: {
    gap: 4,
    marginBottom: spacing.sm,
  },
  collection: {
    gap: spacing.sm,
  },
  collectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collectionTitle: {
    flex: 1,
    gap: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '47.5%',
    flexGrow: 1,
    maxWidth: '48%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  thumb: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    marginTop: 2,
  },
  stateCard: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 32,
  },
});

import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { useNfts } from '@features/nfts/hooks/useNfts';
import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import type { NftItem } from '@shared/nfts/types';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>;

function MiniThumb({ item }: { item: NftItem }) {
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
        { backgroundColor: tokens.colors.accentGlow, alignItems: 'center', justifyContent: 'center' },
      ]}>
      <AppText variant="caption" color="accent" weight="bold">
        NFT
      </AppText>
    </View>
  );
}

/** Compact Home strip linking into the full NFT gallery. */
export function NftPreview() {
  const navigation = useNavigation<Navigation>();
  const { t } = useT();
  const { tokens } = useAppTheme();
  const { nfts, isLoading } = useNfts();

  const preview = useMemo(() => nfts.slice(0, 4), [nfts]);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="body" weight="bold" color="textOnSheet">
          {t('nfts.title')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('NftGallery')}
          hitSlop={8}
          style={[styles.pill, { backgroundColor: tokens.colors.accentGlow }]}>
          <AppText variant="caption" color="accent" weight="bold">
            {t('nfts.seeAll')}
          </AppText>
        </Pressable>
      </View>

      {isLoading && preview.length === 0 ? (
        <AppText variant="caption" color="textMuted">
          {t('nfts.loading')}
        </AppText>
      ) : preview.length === 0 ? (
        <Pressable
          onPress={() => navigation.navigate('NftGallery')}
          style={[
            styles.empty,
            {
              backgroundColor: tokens.colors.surface,
              borderColor: tokens.colors.cardBorder,
            },
          ]}>
          <AppText variant="bodySmall" color="textMuted" align="center">
            {t('nfts.empty')}
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.row}>
          {preview.map(item => (
            <Pressable
              key={`${item.contractAddress}:${item.tokenId}`}
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('NftDetails', {
                  contractAddress: item.contractAddress,
                  tokenId: item.tokenId,
                })
              }
              style={[
                styles.tile,
                {
                  backgroundColor: tokens.colors.surface,
                  borderColor: tokens.colors.cardBorder,
                },
              ]}>
              <MiniThumb item={item} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumb: {
    width: '100%',
    aspectRatio: 1,
  },
  empty: {
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
});

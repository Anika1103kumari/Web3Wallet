import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { SettingsStackParamList } from '@app/navigation/types';
import { validateMnemonic, walletFromMnemonic } from '@crypto/wallet';
import { savePrivateKeyForAccount } from '@services/keychain';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import {
  createAccountId,
  switchActiveAccount,
  useAccountsStore,
} from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';

type ImportAccountNavigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'ImportAccount'
>;

const TIPS = [
  'Use a recovery phrase you already control',
  'Duplicate wallets are blocked automatically',
  'The new wallet becomes your active account',
];

export function ImportAccount() {
  const navigation = useNavigation<ImportAccountNavigation>();
  const accounts = useAccountsStore(state => state.accounts);
  const addAccount = useAccountsStore(state => state.addAccount);
  const setIsWalletCreated = useWalletStore(state => state.setIsWalletCreated);

  const [seedPhrase, setSeedPhrase] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    const normalized = seedPhrase.trim().replace(/\s+/g, ' ');

    if (!validateMnemonic(normalized)) {
      setValidationError('Invalid recovery phrase. Check all words and try again.');
      return;
    }

    setIsImporting(true);
    setValidationError(null);

    try {
      const { address, privateKey } = walletFromMnemonic(normalized);
      const duplicate = accounts.some(
        a => a.address.toLowerCase() === address.toLowerCase(),
      );
      if (duplicate) {
        setValidationError('This wallet is already added.');
        return;
      }

      const accountId = createAccountId('imp');
      await savePrivateKeyForAccount(accountId, privateKey);
      addAccount({
        id: accountId,
        address,
        type: 'mnemonic',
        createdAt: Date.now(),
        label: `Wallet ${accounts.length + 1}`,
      });
      switchActiveAccount(accountId);
      setIsWalletCreated(true);
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'Could not import wallet. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <FlowScreen
      title="Import wallet"
      subtitle="Add another account with a recovery phrase"
      footer={
        <Button
          label="Import wallet"
          variant="primary"
          loading={isImporting}
          disabled={seedPhrase.trim().length === 0}
          onPress={() => void handleImport()}
        />
      }
      bottomSlot={
        <SurfaceCard>
          <AppText variant="label" color="textOnSheet" weight="bold">
            Tips
          </AppText>
          {TIPS.map((tip, i) => (
            <AppText key={tip} variant="bodySmall" color="textSecondaryOnSheet">
              {i + 1}. {tip}
            </AppText>
          ))}
        </SurfaceCard>
      }>
      <Animated.View entering={FadeIn.duration(420)}>
        <SurfaceCard style={styles.formCard}>
          <TextField
            label="Recovery phrase"
            placeholder="word1 word2 word3 …"
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={seedPhrase}
            error={validationError ?? undefined}
            hint="12 words, separated by spaces"
            containerStyle={styles.field}
            style={styles.seedInput}
            textAlignVertical="top"
            onChangeText={text => {
              setSeedPhrase(text);
              if (validationError !== null) {
                setValidationError(null);
              }
            }}
          />
        </SurfaceCard>
      </Animated.View>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  formCard: {
    marginBottom: spacing.base,
  },
  field: {
    marginBottom: 0,
  },
  seedInput: {
    minHeight: 148,
    paddingTop: 14,
    paddingRight: spacing.base,
  },
});

import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { validateMnemonic, walletFromMnemonic } from '@crypto/wallet';
import { savePrivateKeyForAccount } from '@services/keychain';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import { createAccountId, useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';

const TIPS = [
  'Enter all 12 words in the correct order',
  'Separate each word with a space',
  'Your phrase never leaves this device',
];

export function ImportWallet() {
  const setAddress = useWalletStore(state => state.setAddress);
  const setIsWalletCreated = useWalletStore(state => state.setIsWalletCreated);
  const unlock = useWalletStore(state => state.unlock);
  const addAccount = useAccountsStore(state => state.addAccount);
  const setActiveAccountId = useAccountsStore(state => state.setActiveAccountId);

  const [seedPhrase, setSeedPhrase] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    const normalized = seedPhrase.trim().replace(/\s+/g, ' ');

    if (!validateMnemonic(normalized)) {
      setValidationError('Invalid recovery phrase. Check all 12 words and try again.');
      return;
    }

    setIsImporting(true);
    setValidationError(null);

    try {
      const { address, privateKey } = walletFromMnemonic(normalized);
      const accountId = createAccountId('imp');
      await savePrivateKeyForAccount(accountId, privateKey);
      addAccount({
        id: accountId,
        address,
        type: 'mnemonic',
        createdAt: Date.now(),
        label: 'Imported wallet',
      });
      setActiveAccountId(accountId);
      setAddress(address);
      setIsWalletCreated(true);
      unlock();
    } catch {
      Alert.alert('Error', 'Could not import wallet. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <FlowScreen
      title="Import wallet"
      subtitle="Restore with your recovery phrase"
      footer={
        <>
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            Keys stay on-device — we never upload your phrase
          </AppText>
          <Button
            label="Import wallet"
            variant="primary"
            loading={isImporting}
            disabled={seedPhrase.trim().length === 0}
            onPress={() => void handleImport()}
          />
        </>
      }
      bottomSlot={
        <SurfaceCard>
          <AppText variant="label" color="textOnSheet" weight="bold">
            How it works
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

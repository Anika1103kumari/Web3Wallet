import { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { SettingsStackParamList } from '@app/navigation/types';
import { validateMnemonic, walletFromMnemonic } from '@crypto/wallet';
import { savePrivateKeyForAccount } from '@services/keychain';
import { AppText, Button, Screen } from '@shared/components/ui';
import {
  createAccountId,
  switchActiveAccount,
  useAccountsStore,
} from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { radii, spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type ImportAccountNavigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'ImportAccount'
>;

export function ImportAccountScreen() {
  const navigation = useNavigation<ImportAccountNavigation>();
  const { colors } = useAppTheme();
  const accounts = useAccountsStore(state => state.accounts);
  const addAccount = useAccountsStore(state => state.addAccount);
  const setIsWalletCreated = useWalletStore(state => state.setIsWalletCreated);

  const [seedPhrase, setSeedPhrase] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const themedStyles = useMemo(
    () =>
      StyleSheet.create({
        input: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          color: colors.text,
        },
        inputError: {
          borderColor: colors.danger,
        },
        errorText: {
          color: colors.danger,
        },
      }),
    [colors],
  );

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
    <Screen>
      <Animated.View entering={FadeIn.duration(500)} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <AppText variant="h2" style={styles.heading}>
            Import wallet
          </AppText>
          <AppText variant="caption" color="textSecondary" style={styles.subtitle}>
            Add another wallet using a 12-word recovery phrase.
          </AppText>

          <TextInput
            accessibilityLabel="Recovery phrase"
            multiline
            placeholder="word1 word2 word3 ..."
            placeholderTextColor={colors.textSecondary}
            value={seedPhrase}
            onChangeText={text => {
              setSeedPhrase(text);
              if (validationError !== null) {
                setValidationError(null);
              }
            }}
            style={[
              styles.input,
              themedStyles.input,
              validationError !== null && themedStyles.inputError,
            ]}
            textAlignVertical="top"
          />

          {validationError !== null ? (
            <AppText
              variant="caption"
              color="error"
              style={[styles.errorText, themedStyles.errorText]}>
              {validationError}
            </AppText>
          ) : null}
        </ScrollView>

        <Button
          label="Import wallet"
          variant="primary"
          loading={isImporting}
          onPress={() => void handleImport()}
          style={styles.importButton}
        />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  heading: { marginBottom: spacing.xs },
  subtitle: { marginBottom: spacing.md },
  input: {
    minHeight: 140,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.md,
    padding: spacing.md,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  errorText: { marginBottom: spacing.sm },
  importButton: { marginTop: spacing.sm },
});

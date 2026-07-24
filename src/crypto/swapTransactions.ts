import {
  createWalletClient,
  encodeFunctionData,
  formatEther,
  getAddress,
  http,
  maxUint256,
  type Address,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { getPublicClient } from '@shared/api/client';
import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import type { SwapQuote, SwapTokenRef } from '@shared/swap/types';
import { erc20Abi } from '@shared/tokens/erc20Abi';
import { mapTransactionError } from '@crypto/transactions';

function normalizePrivateKey(privateKey: string): Hex {
  const trimmed = privateKey.trim();
  return (trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`) as Hex;
}

async function getWallet(privateKey: string, network: WalletNetwork) {
  const account = privateKeyToAccount(normalizePrivateKey(privateKey));
  const walletClient = createWalletClient({
    account,
    chain: getChainConfig(network).chain,
    transport: http(getRpcUrl(network)),
  });
  return { account, walletClient };
}

/**
 * Ensures ERC-20 allowance for the 0x allowance-holder spender.
 * Returns approve tx hash when an approval was submitted, else null.
 */
export async function ensureSwapAllowance(params: {
  privateKey: string;
  network: WalletNetwork;
  sellToken: SwapTokenRef;
  spender: string;
  amountWei: bigint;
}): Promise<string | null> {
  if (params.sellToken.isNative) {
    return null;
  }

  const publicClient = getPublicClient(params.network);
  const { account, walletClient } = await getWallet(
    params.privateKey,
    params.network,
  );
  const token = getAddress(params.sellToken.address as Address);
  const spender = getAddress(params.spender as Address);

  const allowance = await publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [account.address, spender],
  });

  if (allowance >= params.amountWei) {
    return null;
  }

  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [spender, maxUint256],
  });

  const hash = await walletClient.sendTransaction({
    to: token,
    data,
    account: account,
    chain: getChainConfig(params.network).chain,
  });

  await publicClient.waitForTransactionReceipt({ hash });
  return hash;
}

/**
 * Broadcasts the 0x swap transaction from a firm quote.
 */
export async function executeSwapTransaction(params: {
  privateKey: string;
  network: WalletNetwork;
  quote: SwapQuote;
}): Promise<{ txHash: string }> {
  const { account, walletClient } = await getWallet(
    params.privateKey,
    params.network,
  );
  const publicClient = getPublicClient(params.network);

  const to = getAddress(params.quote.transaction.to as Address);
  const data = params.quote.transaction.data as Hex;
  const value = BigInt(params.quote.transaction.value || '0');
  const gas = params.quote.transaction.gas
    ? BigInt(params.quote.transaction.gas)
    : undefined;

  try {
    const hash = await walletClient.sendTransaction({
      account,
      chain: getChainConfig(params.network).chain,
      to,
      data,
      value,
      gas,
    });
    // Do not block UI on full confirmation — track as pending→success on hash
    void publicClient.waitForTransactionReceipt({ hash }).catch(() => undefined);
    return { txHash: hash };
  } catch (error) {
    throw new Error(mapTransactionError(error));
  }
}

/** Formats quote network fee wei → native decimal string. */
export function formatGasCostEth(gasCostWei: string | null): string {
  if (!gasCostWei) {
    return '—';
  }
  try {
    return formatEther(BigInt(gasCostWei));
  } catch {
    return '—';
  }
}

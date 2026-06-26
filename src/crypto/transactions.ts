import {
  createWalletClient,
  formatEther,
  getAddress,
  http,
  isAddress,
  parseEther,
  type Address,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import { getNativeBalance, getPublicClient } from '@shared/api/client';

/** Estimated costs for an outgoing ETH transfer. */
export type GasFeeEstimate = {
  gasCostEth: string;
  gasCostUSD: string;
  totalCostEth: string;
  isAffordable: boolean;
};

/** Result of a submitted on-chain ETH transfer. */
export type SendEthResult = {
  txHash: string;
};

const DEFAULT_ETH_PRICE_USD = 3000;

/**
 * Dummy sender used only when estimating gas without a known wallet address.
 * Simple transfers to EOAs are typically 21,000 gas regardless of sender.
 */
const GAS_ESTIMATION_ACCOUNT: Address =
  '0x0000000000000000000000000000000000000001';

/**
 * Returns whether a string is a valid EIP-55 Ethereum address.
 */
export function validateEthAddress(address: string): boolean {
  return isAddress(address);
}

/**
 * Estimates network fee and total spend for sending `amountEth` to `toAddress`.
 * Pass `fromAddress` when you need `isAffordable` to reflect the sender's balance.
 *
 * @param toAddress - Recipient address.
 * @param amountEth - Amount to send in ETH (decimal string).
 * @param ethPriceUSD - Spot ETH price for USD display (default 3000).
 * @param fromAddress - Optional sender used for gas simulation and affordability check.
 */
export async function estimateGasFee(
  toAddress: string,
  amountEth: string,
  network: WalletNetwork,
  ethPriceUSD: number = DEFAULT_ETH_PRICE_USD,
  fromAddress?: string,
): Promise<GasFeeEstimate> {
  const publicClient = getPublicClient(network);
  if (!isAddress(toAddress)) {
    throw new Error('Invalid Ethereum address');
  }

  const to = getAddress(toAddress);
  const valueWei = parseEther(amountEth);

  const estimationAccount: Address =
    fromAddress && isAddress(fromAddress)
      ? getAddress(fromAddress)
      : GAS_ESTIMATION_ACCOUNT;

  const [gasPrice, gasLimit] = await Promise.all([
    publicClient.getGasPrice(),
    publicClient.estimateGas({
      account: estimationAccount,
      to,
      value: valueWei,
    }),
  ]);

  const gasCostWei = gasPrice * gasLimit;
  const totalCostWei = valueWei + gasCostWei;

  const gasCostEth = formatEther(gasCostWei);
  const totalCostEth = formatEther(totalCostWei);
  const gasCostUSD = (Number(gasCostEth) * ethPriceUSD).toFixed(2);

  let isAffordable = true;
  if (fromAddress && isAddress(fromAddress)) {
    const balanceEth = await getNativeBalance(fromAddress, network);
    isAffordable = Number(balanceEth) >= Number(totalCostEth);
  }

  return {
    gasCostEth,
    gasCostUSD,
    totalCostEth,
    isAffordable,
  };
}

/**
 * Signs and broadcasts a native coin transfer using the sender's private key.
 * The key is only used in memory for this call and is not logged or persisted here.
 */
export async function sendETH(
  privateKey: string,
  toAddress: string,
  amountEth: string,
  network: WalletNetwork,
): Promise<SendEthResult> {
  const { chain } = getChainConfig(network);
  if (!isAddress(toAddress)) {
    throw new Error('Invalid Ethereum address');
  }

  const normalizedKey = privateKey.trim();
  const account = privateKeyToAccount(
    (normalizedKey.startsWith('0x') ? normalizedKey : `0x${normalizedKey}`) as Hex,
  );
  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(getRpcUrl(network)),
  });

  const txHash = await walletClient.sendTransaction({
    to: getAddress(toAddress),
    value: parseEther(amountEth),
  });

  return { txHash };
}

/**
 * Converts thrown RPC, wallet, or network errors into user-facing copy for the send flow.
 */
export function mapTransactionError(error: unknown): string {
  const message = extractErrorMessage(error).toLowerCase();

  if (
    message.includes('insufficient funds') ||
    message.includes('insufficient balance') ||
    message.includes('exceeds balance')
  ) {
    return 'Not enough ETH to cover amount + gas';
  }

  if (
    message.includes('invalid address') ||
    message.includes('invalid ethereum address') ||
    message.includes('checksum') ||
    message.includes('bad address')
  ) {
    return 'Invalid Ethereum address';
  }

  if (
    message.includes('network') ||
    message.includes('fetch failed') ||
    message.includes('timeout') ||
    message.includes('econnrefused') ||
    message.includes('failed to fetch') ||
    message.includes('socket') ||
    message.includes('connection')
  ) {
    return 'Network error. Check your connection.';
  }

  return 'Transaction failed. Please try again.';
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return '';
}

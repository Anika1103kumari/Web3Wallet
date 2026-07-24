import {
  createWalletClient,
  encodeFunctionData,
  formatEther,
  getAddress,
  http,
  isAddress,
  parseUnits,
  type Address,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { getNativeBalance, getPublicClient } from '@shared/api/client';
import { getErc20Balance } from '@shared/api/tokens';
import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import { erc20Abi } from '@shared/tokens/erc20Abi';
import { mapTransactionError, validateEthAddress } from '@crypto/transactions';

export type Erc20GasEstimate = {
  gasCostEth: string;
  gasCostUSD: string;
  /** True when token balance covers amount and native balance covers gas. */
  isAffordable: boolean;
  /** True when token balance is enough for the amount. */
  hasTokenBalance: boolean;
  /** True when native balance covers estimated gas. */
  hasGasBalance: boolean;
};

export type SendErc20Result = {
  txHash: string;
};

const DEFAULT_ETH_PRICE_USD = 3000;

function normalizePrivateKey(privateKey: string): Hex {
  const trimmed = privateKey.trim();
  return (trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`) as Hex;
}

function parseTokenAmount(amount: string, decimals: number): bigint {
  const cleaned = amount.trim();
  if (!cleaned || Number.isNaN(Number(cleaned)) || Number(cleaned) <= 0) {
    throw new Error('Invalid amount');
  }
  return parseUnits(cleaned, decimals);
}

/**
 * Estimates gas for an ERC-20 `transfer` and checks token + native balances.
 */
export async function estimateErc20TransferGas(params: {
  tokenAddress: string;
  toAddress: string;
  amount: string;
  decimals: number;
  network: WalletNetwork;
  fromAddress: string;
  ethPriceUSD?: number;
}): Promise<Erc20GasEstimate> {
  const {
    tokenAddress,
    toAddress,
    amount,
    decimals,
    network,
    fromAddress,
    ethPriceUSD = DEFAULT_ETH_PRICE_USD,
  } = params;

  if (!validateEthAddress(toAddress)) {
    throw new Error('Invalid Ethereum address');
  }
  if (!validateEthAddress(tokenAddress) || !validateEthAddress(fromAddress)) {
    throw new Error('Invalid contract or sender address');
  }

  const token = getAddress(tokenAddress);
  const to = getAddress(toAddress);
  const from = getAddress(fromAddress);
  const amountWei = parseTokenAmount(amount, decimals);

  const publicClient = getPublicClient(network);
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'transfer',
    args: [to, amountWei],
  });

  const [gasPrice, gasLimit, tokenBal, nativeBal] = await Promise.all([
    publicClient.getGasPrice(),
    publicClient.estimateGas({
      account: from,
      to: token,
      data,
    }),
    getErc20Balance(from, token, network, decimals),
    getNativeBalance(from, network),
  ]);

  const gasCostWei = gasPrice * gasLimit;
  const gasCostEth = formatEther(gasCostWei);
  const gasCostUSD = (Number(gasCostEth) * ethPriceUSD).toFixed(2);

  const hasTokenBalance = Number(tokenBal.balance) >= Number(amount);
  const hasGasBalance = Number(nativeBal) >= Number(gasCostEth);

  return {
    gasCostEth,
    gasCostUSD,
    hasTokenBalance,
    hasGasBalance,
    isAffordable: hasTokenBalance && hasGasBalance,
  };
}

/**
 * Signs and broadcasts an ERC-20 transfer. Private key stays in memory for this call only.
 */
export async function sendErc20(params: {
  privateKey: string;
  tokenAddress: string;
  toAddress: string;
  amount: string;
  decimals: number;
  network: WalletNetwork;
}): Promise<SendErc20Result> {
  const { privateKey, tokenAddress, toAddress, amount, decimals, network } =
    params;

  if (!isAddress(toAddress) || !isAddress(tokenAddress)) {
    throw new Error('Invalid Ethereum address');
  }

  const { chain } = getChainConfig(network);
  const account = privateKeyToAccount(normalizePrivateKey(privateKey));
  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(getRpcUrl(network)),
  });

  const amountWei = parseTokenAmount(amount, decimals);
  const hash = await walletClient.writeContract({
    address: getAddress(tokenAddress) as Address,
    abi: erc20Abi,
    functionName: 'transfer',
    args: [getAddress(toAddress) as Address, amountWei],
  });

  return { txHash: hash };
}

export function mapErc20TransferError(error: unknown, symbol: string): string {
  const mapped = mapTransactionError(error);
  if (mapped.includes('Not enough ETH')) {
    return `Not enough ${symbol} or native gas to complete this transfer`;
  }
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (message.includes('transfer amount exceeds balance') || message.includes('exceeds balance')) {
    return `Insufficient ${symbol} balance`;
  }
  if (message.includes('execution reverted')) {
    return 'Token transfer was rejected by the contract';
  }
  return mapped;
}

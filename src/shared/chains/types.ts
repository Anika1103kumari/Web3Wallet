/** Supported EVM networks in the wallet (extensible registry). */
export type WalletNetwork =
  | 'sepolia'
  | 'mainnet'
  | 'polygon'
  | 'polygonAmoy'
  | 'bsc'
  | 'bscTestnet';

/** Networks shown in the network picker (mainnets + common testnets). */
export const SUPPORTED_NETWORKS: readonly WalletNetwork[] = [
  'sepolia',
  'mainnet',
  'polygon',
  'polygonAmoy',
  'bsc',
  'bscTestnet',
] as const;

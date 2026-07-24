import { create } from 'zustand';

import type {
  WcSessionProposal,
  WcSessionRequest,
  WcSessionView,
} from '@services/walletConnect/types';

export type WalletConnectStatus = 'idle' | 'connecting' | 'ready' | 'error';

type WalletConnectState = {
  status: WalletConnectStatus;
  sessions: WcSessionView[];
  pendingProposal: WcSessionProposal | null;
  pendingRequest: WcSessionRequest | null;
  pairing: boolean;
  error: string | null;
};

type WalletConnectActions = {
  setStatus: (status: WalletConnectStatus) => void;
  setSessions: (sessions: WcSessionView[]) => void;
  setPendingProposal: (proposal: WcSessionProposal | null) => void;
  setPendingRequest: (request: WcSessionRequest | null) => void;
  setPairing: (pairing: boolean) => void;
  setError: (error: string | null) => void;
  clearPending: () => void;
};

/**
 * Ephemeral WC UI state. Session persistence lives in WalletConnect Core storage;
 * this store only mirrors what the UI needs to render.
 */
export const useWalletConnectStore = create<
  WalletConnectState & WalletConnectActions
>(set => ({
  status: 'idle',
  sessions: [],
  pendingProposal: null,
  pendingRequest: null,
  pairing: false,
  error: null,

  setStatus: status => set({ status }),
  setSessions: sessions => set({ sessions }),
  setPendingProposal: pendingProposal => set({ pendingProposal }),
  setPendingRequest: pendingRequest => set({ pendingRequest }),
  setPairing: pairing => set({ pairing }),
  setError: error => set({ error }),
  clearPending: () => set({ pendingProposal: null, pendingRequest: null }),
}));

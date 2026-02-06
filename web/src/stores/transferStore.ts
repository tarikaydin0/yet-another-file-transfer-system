import { create } from 'zustand';
import type { TransferInfo, TransferId } from '../types';

interface TransferState {
  transfers: TransferInfo[];
  setTransfers: (transfers: TransferInfo[]) => void;
  updateTransfer: (transfer: TransferInfo) => void;
  completeTransfer: (transferId: TransferId) => void;
  failTransfer: (transferId: TransferId, error: string) => void;
  removeTransfer: (transferId: TransferId) => void;
}

export const useTransferStore = create<TransferState>((set) => ({
  transfers: [],

  setTransfers: (transfers) => set({ transfers }),

  updateTransfer: (transfer) =>
    set((state) => {
      const idx = state.transfers.findIndex(
        (t) => t.transfer_id === transfer.transfer_id
      );
      if (idx >= 0) {
        const updated = [...state.transfers];
        updated[idx] = transfer;
        return { transfers: updated };
      }
      return { transfers: [...state.transfers, transfer] };
    }),

  completeTransfer: (transferId) =>
    set((state) => ({
      transfers: state.transfers.map((t) =>
        t.transfer_id === transferId
          ? { ...t, status: 'completed' as const }
          : t
      ),
    })),

  failTransfer: (transferId, error) =>
    set((state) => ({
      transfers: state.transfers.map((t) =>
        t.transfer_id === transferId
          ? { ...t, status: { failed: error } }
          : t
      ),
    })),

  removeTransfer: (transferId) =>
    set((state) => ({
      transfers: state.transfers.filter(
        (t) => t.transfer_id !== transferId
      ),
    })),
}));

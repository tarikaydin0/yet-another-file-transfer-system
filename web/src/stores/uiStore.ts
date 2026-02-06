import { create } from 'zustand';

type SidePanel = 'devices' | null;

interface UIState {
  sidePanel: SidePanel;
  showQr: boolean;
  togglePanel: (panel: SidePanel) => void;
  setShowQr: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidePanel: null,
  showQr: false,

  togglePanel: (panel) =>
    set((state) => ({ sidePanel: state.sidePanel === panel ? null : panel })),

  setShowQr: (open) => set({ showQr: open }),
}));
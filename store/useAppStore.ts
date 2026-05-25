"use client";

import { create } from "zustand";

interface ConfirmDialog {
  open: boolean;
  title: string;
  description?: string;
  onConfirm: () => void;
}

interface AppStore {
  mobileSidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  activeFilters: Record<string, string>;
  setFilter: (key: string, value: string) => void;
  clearFilters: () => void;

  confirmDialog: ConfirmDialog | null;
  openConfirm: (dialog: Omit<ConfirmDialog, "open">) => void;
  closeConfirm: () => void;
}

export const useAppStore = create<AppStore>((set) => ({
  mobileSidebarOpen: false,
  toggleSidebar: () => set((s) => ({ mobileSidebarOpen: !s.mobileSidebarOpen })),
  setSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

  activeFilters: {},
  setFilter: (key, value) =>
    set((s) => ({ activeFilters: { ...s.activeFilters, [key]: value } })),
  clearFilters: () => set({ activeFilters: {} }),

  confirmDialog: null,
  openConfirm: (dialog) => set({ confirmDialog: { ...dialog, open: true } }),
  closeConfirm: () => set({ confirmDialog: null }),
}));

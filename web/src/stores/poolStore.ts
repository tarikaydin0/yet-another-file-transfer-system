import { create } from 'zustand';
import type { PoolEntry, FileId } from '../types';

interface PoolState {
  files: PoolEntry[];
  setFiles: (files: PoolEntry[]) => void;
  addFile: (file: PoolEntry) => void;
  removeFile: (fileId: FileId) => void;
  getFile: (fileId: FileId) => PoolEntry | undefined;
}

export const usePoolStore = create<PoolState>((set, get) => ({
  files: [],

  setFiles: (files) => set({ files }),

  addFile: (file) =>
    set((state) => {
      // Prevent duplicates
      const exists = state.files.some(
        (f) => f.metadata.file_id === file.metadata.file_id
      );
      if (exists) return state;
      return { files: [...state.files, file] };
    }),

  removeFile: (fileId) =>
    set((state) => ({
      files: state.files.filter((f) => f.metadata.file_id !== fileId),
    })),

  getFile: (fileId) =>
    get().files.find((f) => f.metadata.file_id === fileId),
}));

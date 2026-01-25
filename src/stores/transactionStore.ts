// ============================================
// Transaction Store (Zustand)
// ============================================
// Global state management for transactions

import { create } from 'zustand';
import {
  Transaction,
  TransactionInput,
  TransactionFilter,
  Category,
  StatisticsSummary,
  SyncStatus,
} from '../types';
import {
  addTransaction as addTransactionService,
  editTransaction as editTransactionService,
  deleteTransaction as deleteTransactionService,
  listTransactions,
  getRecentTransactions,
  getAllCategories,
} from '../services/transactionService';
import {
  getStatisticsSummary,
  getBalanceSummary,
} from '../services/statisticsService';
import {
  syncPendingTransactions,
  getSyncStatus,
  forceSyncAll,
} from '../services/syncService';

interface TransactionStore {
  // State
  transactions: Transaction[];
  recentTransactions: Transaction[];
  categories: Category[];
  filter: TransactionFilter;
  searchQuery: string;
  isLoading: boolean;
  error: string | null;

  // Statistics
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  monthlyIncome: number;
  monthlyExpense: number;
  statistics: StatisticsSummary | null;

  // Sync state
  syncStatus: SyncStatus;
  pendingSyncCount: number;

  // Actions
  loadTransactions: () => Promise<void>;
  loadRecentTransactions: () => Promise<void>;
  loadCategories: () => Promise<void>;
  loadStatistics: () => Promise<void>;
  loadBalanceSummary: () => Promise<void>;

  addTransaction: (input: TransactionInput) => Promise<{ success: boolean; error?: string }>;
  updateTransaction: (id: string, input: Partial<TransactionInput>) => Promise<{ success: boolean; error?: string }>;
  removeTransaction: (id: string) => Promise<{ success: boolean; error?: string }>;

  setFilter: (filter: TransactionFilter) => void;
  setSearchQuery: (query: string) => void;

  syncData: () => Promise<void>;
  checkSyncStatus: () => Promise<void>;

  clearError: () => void;
  reset: () => void;
}

export const useTransactionStore = create<TransactionStore>((set, get) => ({
  // Initial state
  transactions: [],
  recentTransactions: [],
  categories: [],
  filter: 'all',
  searchQuery: '',
  isLoading: false,
  error: null,

  // Statistics initial state
  totalBalance: 0,
  totalIncome: 0,
  totalExpense: 0,
  monthlyIncome: 0,
  monthlyExpense: 0,
  statistics: null,

  // Sync state
  syncStatus: 'idle',
  pendingSyncCount: 0,

  // Load transactions based on current filter
  loadTransactions: async () => {
    try {
      set({ isLoading: true, error: null });

      const { filter, searchQuery } = get();
      const result = await listTransactions({
        filter,
        searchQuery: searchQuery || undefined,
      });

      if (result.success && result.data) {
        set({
          transactions: result.data,
          isLoading: false,
        });
      } else {
        set({
          error: result.error || 'Gagal memuat transaksi',
          isLoading: false,
        });
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
    }
  },

  // Load recent transactions for dashboard
  loadRecentTransactions: async () => {
    try {
      const result = await getRecentTransactions(5);

      if (result.success && result.data) {
        set({ recentTransactions: result.data });
      }
    } catch (error: any) {
      console.error('Load recent transactions error:', error);
    }
  },

  // Load categories
  loadCategories: async () => {
    try {
      const result = await getAllCategories();

      if (result.success && result.data) {
        set({ categories: result.data });
      }
    } catch (error: any) {
      console.error('Load categories error:', error);
    }
  },

  // Load full statistics
  loadStatistics: async () => {
    try {
      set({ isLoading: true });

      const result = await getStatisticsSummary();

      if (result.success && result.data) {
        set({
          statistics: result.data,
          totalBalance: result.data.totalBalance,
          totalIncome: result.data.totalIncome,
          totalExpense: result.data.totalExpense,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error: any) {
      console.error('Load statistics error:', error);
      set({ isLoading: false });
    }
  },

  // Load balance summary (lighter than full statistics)
  loadBalanceSummary: async () => {
    try {
      const result = await getBalanceSummary();

      if (result.success && result.data) {
        set({
          totalBalance: result.data.totalBalance,
          totalIncome: result.data.totalIncome,
          totalExpense: result.data.totalExpense,
          monthlyIncome: result.data.monthlyIncome,
          monthlyExpense: result.data.monthlyExpense,
        });
      }
    } catch (error: any) {
      console.error('Load balance summary error:', error);
    }
  },

  // Add new transaction
  addTransaction: async (input: TransactionInput) => {
    try {
      set({ isLoading: true, error: null });

      const result = await addTransactionService(input);

      if (result.success && result.data) {
        // Reload data
        await get().loadTransactions();
        await get().loadRecentTransactions();
        await get().loadBalanceSummary();

        // Trigger sync
        get().syncData();

        set({ isLoading: false });
        return { success: true };
      } else {
        set({
          error: result.error || 'Gagal menambah transaksi',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Update transaction
  updateTransaction: async (id: string, input: Partial<TransactionInput>) => {
    try {
      set({ isLoading: true, error: null });

      const result = await editTransactionService(id, input);

      if (result.success) {
        // Reload data
        await get().loadTransactions();
        await get().loadRecentTransactions();
        await get().loadBalanceSummary();

        // Trigger sync
        get().syncData();

        set({ isLoading: false });
        return { success: true };
      } else {
        set({
          error: result.error || 'Gagal mengupdate transaksi',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Remove transaction
  removeTransaction: async (id: string) => {
    try {
      set({ isLoading: true, error: null });

      const result = await deleteTransactionService(id);

      if (result.success) {
        // Reload data
        await get().loadTransactions();
        await get().loadRecentTransactions();
        await get().loadBalanceSummary();

        // Trigger sync
        get().syncData();

        set({ isLoading: false });
        return { success: true };
      } else {
        set({
          error: result.error || 'Gagal menghapus transaksi',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Set filter
  setFilter: (filter: TransactionFilter) => {
    set({ filter });
    get().loadTransactions();
  },

  // Set search query
  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
    get().loadTransactions();
  },

  // Sync data with server
  syncData: async () => {
    try {
      set({ syncStatus: 'syncing' });

      const result = await syncPendingTransactions();

      if (result.success) {
        set({ syncStatus: 'idle', pendingSyncCount: 0 });
      } else {
        set({ syncStatus: 'error' });
      }
    } catch (error) {
      console.error('Sync error:', error);
      set({ syncStatus: 'error' });
    }
  },

  // Check sync status
  checkSyncStatus: async () => {
    try {
      const status = await getSyncStatus();
      set({
        syncStatus: status.status,
        pendingSyncCount: status.pendingCount,
      });
    } catch (error) {
      console.error('Check sync status error:', error);
    }
  },

  // Clear error
  clearError: () => {
    set({ error: null });
  },

  // Reset store (on logout)
  reset: () => {
    set({
      transactions: [],
      recentTransactions: [],
      filter: 'all',
      searchQuery: '',
      isLoading: false,
      error: null,
      totalBalance: 0,
      totalIncome: 0,
      totalExpense: 0,
      monthlyIncome: 0,
      monthlyExpense: 0,
      statistics: null,
      syncStatus: 'idle',
      pendingSyncCount: 0,
    });
  },
}));

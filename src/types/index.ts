// ============================================
// Type Definitions for Personal Finance Tracker
// ============================================

import { z } from 'zod';

// ============================================
// User Types
// ============================================

export interface User {
  uid: string;
  email: string;
  fullName: string;
  createdAt: number;
  settings: UserSettings;
  statistics?: UserStatistics;
}

export interface UserSettings {
  notifications: boolean;
  language: string;
  theme: 'light' | 'dark' | 'system';
  currency: string;
  biometricEnabled: boolean;
}

export interface UserStatistics {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  lastUpdated: number;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  notifications: true,
  language: 'Indonesia',
  theme: 'dark',
  currency: 'IDR',
  biometricEnabled: false,
};

// ============================================
// Transaction Types
// ============================================

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  uid: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  categoryIcon: string;
  note: string;
  date: number; // Unix timestamp
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  isSynced: boolean;
  syncAction: SyncAction | null;
}

export interface TransactionInput {
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  categoryIcon: string;
  note?: string;
  date?: number;
}

// Zod validation schema for transaction input
export const TransactionInputSchema = z.object({
  title: z.string().min(1, 'Judul transaksi wajib diisi'),
  amount: z.number().positive('Jumlah harus lebih dari 0'),
  type: z.enum(['income', 'expense']),
  category: z.string().min(1, 'Kategori wajib dipilih'),
  categoryIcon: z.string().min(1),
  note: z.string().optional().default(''),
  date: z.number().optional(),
});

// ============================================
// Category Types
// ============================================

export interface Category {
  id: string;
  uid: string; // 'system' for default categories
  name: string;
  icon: string;
  type: TransactionType;
  color: string;
  isCustom: boolean;
  isSynced: boolean;
}

// Default expense categories
export const DEFAULT_EXPENSE_CATEGORIES: Omit<Category, 'uid' | 'isSynced'>[] = [
  { id: 'exp_1', name: 'Makanan', icon: 'fast-food', type: 'expense', color: '#FF6B6B', isCustom: false },
  { id: 'exp_2', name: 'Transport', icon: 'car', type: 'expense', color: '#4ECDC4', isCustom: false },
  { id: 'exp_3', name: 'Belanja', icon: 'cart', type: 'expense', color: '#45B7D1', isCustom: false },
  { id: 'exp_4', name: 'Tagihan', icon: 'receipt', type: 'expense', color: '#96CEB4', isCustom: false },
  { id: 'exp_5', name: 'Hiburan', icon: 'film', type: 'expense', color: '#FFEAA7', isCustom: false },
  { id: 'exp_6', name: 'Kesehatan', icon: 'medkit', type: 'expense', color: '#DDA0DD', isCustom: false },
  { id: 'exp_7', name: 'Pendidikan', icon: 'school', type: 'expense', color: '#98D8C8', isCustom: false },
  { id: 'exp_8', name: 'Lainnya', icon: 'ellipsis-horizontal', type: 'expense', color: '#B8B8B8', isCustom: false },
];

// Default income categories
export const DEFAULT_INCOME_CATEGORIES: Omit<Category, 'uid' | 'isSynced'>[] = [
  { id: 'inc_1', name: 'Gaji', icon: 'cash', type: 'income', color: '#13ECA4', isCustom: false },
  { id: 'inc_2', name: 'Bisnis', icon: 'briefcase', type: 'income', color: '#00D4AA', isCustom: false },
  { id: 'inc_3', name: 'Hadiah', icon: 'gift', type: 'income', color: '#7FDBCA', isCustom: false },
  { id: 'inc_4', name: 'Investasi', icon: 'trending-up', type: 'income', color: '#5DADE2', isCustom: false },
  { id: 'inc_5', name: 'Lainnya', icon: 'ellipsis-horizontal', type: 'income', color: '#AED6F1', isCustom: false },
];

// ============================================
// Sync Types
// ============================================

export type SyncAction = 'create' | 'update' | 'delete';

export interface SyncQueueItem {
  id: number;
  tableName: string;
  recordId: string;
  action: SyncAction;
  payload: string; // JSON string
  createdAt: number;
  retryCount: number;
  lastError: string | null;
}

export interface SyncResult {
  success: boolean;
  syncedCount: number;
  failedCount: number;
  errors: string[];
}

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline';

// ============================================
// Statistics Types
// ============================================

export interface CategoryStat {
  id: string;
  name: string;
  icon: string;
  amount: number;
  percentage: number;
  color: string;
  transactionCount: number;
}

export interface MonthlyStats {
  month: number; // 1-12
  year: number;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  categoryBreakdown: CategoryStat[];
}

export interface DailySpending {
  date: string;
  amount: number;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
}

export interface StatisticsSummary {
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  monthlyStats: MonthlyStats;
  weeklySpending: DailySpending[];
  topCategories: CategoryStat[];
}

// ============================================
// Auth Types
// ============================================

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  fullName: string;
}

// Zod validation schemas for auth
export const LoginCredentialsSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
});

export const RegisterCredentialsSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  fullName: z.string().min(2, 'Nama minimal 2 karakter'),
});

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================
// Filter Types
// ============================================

export type TransactionFilter = 'all' | 'income' | 'expense';

export interface TransactionQueryParams {
  filter?: TransactionFilter;
  startDate?: number;
  endDate?: number;
  category?: string;
  searchQuery?: string;
  limit?: number;
  offset?: number;
}

// ============================================
// Network Types
// ============================================

export interface NetworkState {
  isConnected: boolean;
  isInternetReachable: boolean | null;
}

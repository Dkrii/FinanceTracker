// ============================================
// Transaction Service
// ============================================
// Handles transaction CRUD operations with offline-first approach

import * as Crypto from 'expo-crypto';
import {
  Transaction,
  TransactionInput,
  TransactionInputSchema,
  TransactionType,
  TransactionQueryParams,
  ApiResponse,
  Category,
} from '../types';
import {
  insertTransaction,
  updateTransaction as updateTransactionDB,
  getTransaction,
  getTransactions,
  softDeleteTransaction,
  addToSyncQueue,
  getCategories,
  markTransactionSynced,
} from './databaseService';
import { getCurrentFirebaseUser } from './authService';

// ============================================
// Transaction CRUD Operations
// ============================================

/**
 * Add a new transaction
 * - Validates input
 * - Saves to SQLite immediately
 * - Queues for Firebase sync
 */
export async function addTransaction(
  input: TransactionInput
): Promise<ApiResponse<Transaction>> {
  try {
    // Validate input
    const validationResult = TransactionInputSchema.safeParse(input);
    if (!validationResult.success) {
      const firstError = validationResult.error.issues[0];
      return {
        success: false,
        error: firstError.message,
      };
    }

    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const now = Date.now();
    const transaction: Transaction = {
      id: Crypto.randomUUID(),
      uid: currentUser.uid,
      title: input.title,
      amount: input.amount,
      type: input.type,
      category: input.category,
      categoryIcon: input.categoryIcon,
      note: input.note || '',
      date: input.date || now,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      isSynced: false,
      syncAction: 'create',
    };

    // Insert to SQLite
    await insertTransaction(transaction);

    // Add to sync queue
    await addToSyncQueue('transactions', transaction.id, 'create', transaction);

    return {
      success: true,
      data: transaction,
      message: 'Transaksi berhasil ditambahkan',
    };
  } catch (error: any) {
    console.error('Add transaction error:', error);
    return {
      success: false,
      error: 'Gagal menambahkan transaksi',
    };
  }
}

/**
 * Update an existing transaction
 */
export async function editTransaction(
  id: string,
  input: Partial<TransactionInput>
): Promise<ApiResponse<Transaction>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    // Get existing transaction
    const existing = await getTransaction(id);
    if (!existing) {
      return {
        success: false,
        error: 'Transaksi tidak ditemukan',
      };
    }

    // Verify ownership
    if (existing.uid !== currentUser.uid) {
      return {
        success: false,
        error: 'Akses ditolak',
      };
    }

    const now = Date.now();
    const updates: Partial<Transaction> & { id: string } = {
      id,
      ...input,
      updatedAt: now,
      isSynced: false,
      syncAction: existing.syncAction === 'create' ? 'create' : 'update',
    };

    // Update in SQLite
    await updateTransactionDB(updates);

    // Get updated transaction
    const updated = await getTransaction(id);

    // Add to sync queue (only if not already a pending create)
    if (existing.syncAction !== 'create' && updated) {
      await addToSyncQueue('transactions', id, 'update', updated);
    }

    return {
      success: true,
      data: updated!,
      message: 'Transaksi berhasil diupdate',
    };
  } catch (error: any) {
    console.error('Edit transaction error:', error);
    return {
      success: false,
      error: 'Gagal mengupdate transaksi',
    };
  }
}

/**
 * Delete a transaction (soft delete)
 */
export async function deleteTransaction(id: string): Promise<ApiResponse<void>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    // Get existing transaction
    const existing = await getTransaction(id);
    if (!existing) {
      return {
        success: false,
        error: 'Transaksi tidak ditemukan',
      };
    }

    // Verify ownership
    if (existing.uid !== currentUser.uid) {
      return {
        success: false,
        error: 'Akses ditolak',
      };
    }

    // Soft delete in SQLite
    await softDeleteTransaction(id);

    // Add to sync queue
    await addToSyncQueue('transactions', id, 'delete', { id, deletedAt: Date.now() });

    return {
      success: true,
      message: 'Transaksi berhasil dihapus',
    };
  } catch (error: any) {
    console.error('Delete transaction error:', error);
    return {
      success: false,
      error: 'Gagal menghapus transaksi',
    };
  }
}

/**
 * Get a single transaction by ID
 */
export async function getTransactionById(
  id: string
): Promise<ApiResponse<Transaction>> {
  try {
    const transaction = await getTransaction(id);
    
    if (!transaction) {
      return {
        success: false,
        error: 'Transaksi tidak ditemukan',
      };
    }

    const currentUser = getCurrentFirebaseUser();
    if (currentUser && transaction.uid !== currentUser.uid) {
      return {
        success: false,
        error: 'Akses ditolak',
      };
    }

    return {
      success: true,
      data: transaction,
    };
  } catch (error: any) {
    console.error('Get transaction error:', error);
    return {
      success: false,
      error: 'Gagal mengambil data transaksi',
    };
  }
}

/**
 * Get list of transactions with filters
 */
export async function listTransactions(
  params: TransactionQueryParams = {}
): Promise<ApiResponse<Transaction[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const transactions = await getTransactions(currentUser.uid, {
      type: params.filter === 'all' ? undefined : params.filter,
      startDate: params.startDate,
      endDate: params.endDate,
      category: params.category,
      searchQuery: params.searchQuery,
      limit: params.limit,
      offset: params.offset,
    });

    return {
      success: true,
      data: transactions,
    };
  } catch (error: any) {
    console.error('List transactions error:', error);
    return {
      success: false,
      error: 'Gagal mengambil daftar transaksi',
    };
  }
}

/**
 * Get recent transactions (for dashboard)
 */
export async function getRecentTransactions(
  limit: number = 5
): Promise<ApiResponse<Transaction[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const transactions = await getTransactions(currentUser.uid, { limit });

    return {
      success: true,
      data: transactions,
    };
  } catch (error: any) {
    console.error('Get recent transactions error:', error);
    return {
      success: false,
      error: 'Gagal mengambil transaksi terbaru',
    };
  }
}

/**
 * Get transactions by date range
 */
export async function getTransactionsByDateRange(
  startDate: number,
  endDate: number,
  type?: TransactionType
): Promise<ApiResponse<Transaction[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const transactions = await getTransactions(currentUser.uid, {
      startDate,
      endDate,
      type,
    });

    return {
      success: true,
      data: transactions,
    };
  } catch (error: any) {
    console.error('Get transactions by date range error:', error);
    return {
      success: false,
      error: 'Gagal mengambil transaksi',
    };
  }
}

/**
 * Search transactions by title
 */
export async function searchTransactions(
  query: string
): Promise<ApiResponse<Transaction[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const transactions = await getTransactions(currentUser.uid, {
      searchQuery: query,
    });

    return {
      success: true,
      data: transactions,
    };
  } catch (error: any) {
    console.error('Search transactions error:', error);
    return {
      success: false,
      error: 'Gagal mencari transaksi',
    };
  }
}

// ============================================
// Category Operations
// ============================================

/**
 * Get all categories
 */
export async function getAllCategories(
  type?: TransactionType
): Promise<ApiResponse<Category[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    const categories = await getCategories(type, currentUser?.uid);

    return {
      success: true,
      data: categories,
    };
  } catch (error: any) {
    console.error('Get categories error:', error);
    return {
      success: false,
      error: 'Gagal mengambil kategori',
    };
  }
}

/**
 * Get expense categories
 */
export async function getExpenseCategories(): Promise<ApiResponse<Category[]>> {
  return getAllCategories('expense');
}

/**
 * Get income categories
 */
export async function getIncomeCategories(): Promise<ApiResponse<Category[]>> {
  return getAllCategories('income');
}

// ============================================
// Helper Functions
// ============================================

/**
 * Get transactions count
 */
export async function getTransactionsCount(): Promise<number> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) return 0;

    const transactions = await getTransactions(currentUser.uid);
    return transactions.length;
  } catch {
    return 0;
  }
}

/**
 * Check if transaction belongs to current user
 */
export async function isTransactionOwner(transactionId: string): Promise<boolean> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) return false;

    const transaction = await getTransaction(transactionId);
    return transaction?.uid === currentUser.uid;
  } catch {
    return false;
  }
}

// ============================================
// Sync Service
// ============================================
// Handles data synchronization between SQLite and Firebase

import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  writeBatch,
  Timestamp,
  deleteDoc,
} from 'firebase/firestore';
import { db, COLLECTIONS } from '../config/firebase';
import { getCurrentFirebaseUser } from './authService';
import {
  getSyncQueue,
  removeSyncQueueItem,
  updateSyncQueueRetry,
  clearSyncQueue,
  getSyncQueueCount,
  getUnsyncedTransactions,
  markTransactionSynced,
  bulkUpdateTransactions,
  getTransactions,
  getUser,
  saveUser,
} from './databaseService';
import {
  Transaction,
  SyncResult,
  SyncStatus,
  SyncQueueItem,
  User,
  NetworkState,
} from '../types';

// ============================================
// Network State Management
// ============================================

let isConnected = false;
let networkUnsubscribe: (() => void) | null = null;

/**
 * Initialize network listener
 */
export function initNetworkListener(
  onStatusChange?: (state: NetworkState) => void
): void {
  networkUnsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
    isConnected = state.isConnected ?? false;
    
    if (onStatusChange) {
      onStatusChange({
        isConnected: state.isConnected ?? false,
        isInternetReachable: state.isInternetReachable,
      });
    }

    // Auto-sync when connection is restored
    if (isConnected) {
      syncPendingTransactions().catch(console.error);
    }
  });
}

/**
 * Cleanup network listener
 */
export function cleanupNetworkListener(): void {
  if (networkUnsubscribe) {
    networkUnsubscribe();
    networkUnsubscribe = null;
  }
}

/**
 * Check current network status
 */
export async function checkNetworkStatus(): Promise<NetworkState> {
  const state = await NetInfo.fetch();
  isConnected = state.isConnected ?? false;
  
  return {
    isConnected: state.isConnected ?? false,
    isInternetReachable: state.isInternetReachable,
  };
}

/**
 * Check if device is online
 */
export function isOnline(): boolean {
  return isConnected;
}

// ============================================
// Sync Operations
// ============================================

/**
 * Sync all pending transactions to Firebase
 */
export async function syncPendingTransactions(): Promise<SyncResult> {
  const result: SyncResult = {
    success: true,
    syncedCount: 0,
    failedCount: 0,
    errors: [],
  };

  try {
    // Check network
    const networkState = await checkNetworkStatus();
    if (!networkState.isConnected) {
      return {
        ...result,
        success: false,
        errors: ['Tidak ada koneksi internet'],
      };
    }

    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        ...result,
        success: false,
        errors: ['User tidak terautentikasi'],
      };
    }

    // Get pending items from sync queue
    const syncQueue = await getSyncQueue(3);

    if (syncQueue.length === 0) {
      return result;
    }

    // Process each item
    for (const item of syncQueue) {
      try {
        await processSyncQueueItem(item, currentUser.uid);
        await removeSyncQueueItem(item.id);
        result.syncedCount++;
      } catch (error: any) {
        console.error(`Sync error for ${item.recordId}:`, error);
        await updateSyncQueueRetry(item.id, error.message);
        result.failedCount++;
        result.errors.push(`${item.recordId}: ${error.message}`);
      }
    }

    // Mark synced transactions
    const unsyncedTransactions = await getUnsyncedTransactions(currentUser.uid);
    for (const tx of unsyncedTransactions) {
      if (!syncQueue.find(q => q.recordId === tx.id)) {
        await markTransactionSynced(tx.id);
      }
    }

    result.success = result.failedCount === 0;
    return result;
  } catch (error: any) {
    console.error('Sync pending transactions error:', error);
    return {
      ...result,
      success: false,
      errors: [error.message],
    };
  }
}

/**
 * Process a single sync queue item
 */
async function processSyncQueueItem(
  item: SyncQueueItem,
  uid: string
): Promise<void> {
  const payload = JSON.parse(item.payload);

  switch (item.tableName) {
    case 'transactions':
      await syncTransaction(item.recordId, item.action, payload, uid);
      break;
    // Add more table handlers as needed
    default:
      throw new Error(`Unknown table: ${item.tableName}`);
  }
}

/**
 * Sync a single transaction to Firebase
 */
async function syncTransaction(
  id: string,
  action: string,
  payload: any,
  uid: string
): Promise<void> {
  const docRef = doc(db, COLLECTIONS.TRANSACTIONS, id);

  switch (action) {
    case 'create':
    case 'update':
      await setDoc(docRef, {
        ...payload,
        uid,
        date: Timestamp.fromMillis(payload.date),
        createdAt: Timestamp.fromMillis(payload.createdAt),
        updatedAt: Timestamp.fromMillis(payload.updatedAt),
        deletedAt: payload.deletedAt ? Timestamp.fromMillis(payload.deletedAt) : null,
      }, { merge: true });
      break;

    case 'delete':
      // Soft delete - update the document with deletedAt
      await setDoc(docRef, {
        deletedAt: Timestamp.fromMillis(payload.deletedAt || Date.now()),
        updatedAt: Timestamp.fromMillis(Date.now()),
      }, { merge: true });
      break;

    default:
      throw new Error(`Unknown sync action: ${action}`);
  }

  // Mark as synced in local DB
  await markTransactionSynced(id);
}

// ============================================
// Fetch Remote Updates
// ============================================

/**
 * Fetch remote updates from Firebase since last sync
 */
export async function fetchRemoteUpdates(
  lastSyncedAt?: number
): Promise<SyncResult> {
  const result: SyncResult = {
    success: true,
    syncedCount: 0,
    failedCount: 0,
    errors: [],
  };

  try {
    // Check network
    const networkState = await checkNetworkStatus();
    if (!networkState.isConnected) {
      return {
        ...result,
        success: false,
        errors: ['Tidak ada koneksi internet'],
      };
    }

    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        ...result,
        success: false,
        errors: ['User tidak terautentikasi'],
      };
    }

    // Build query
    let q;
    const transactionsRef = collection(db, COLLECTIONS.TRANSACTIONS);

    if (lastSyncedAt) {
      q = query(
        transactionsRef,
        where('uid', '==', currentUser.uid),
        where('updatedAt', '>', Timestamp.fromMillis(lastSyncedAt)),
        orderBy('updatedAt', 'desc')
      );
    } else {
      // Initial sync - get all
      q = query(
        transactionsRef,
        where('uid', '==', currentUser.uid),
        orderBy('updatedAt', 'desc')
      );
    }

    const snapshot = await getDocs(q);
    const remoteTransactions: Transaction[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      remoteTransactions.push({
        id: doc.id,
        uid: data.uid,
        title: data.title,
        amount: data.amount,
        type: data.type,
        category: data.category,
        categoryIcon: data.categoryIcon,
        note: data.note || '',
        date: data.date?.toMillis() || Date.now(),
        createdAt: data.createdAt?.toMillis() || Date.now(),
        updatedAt: data.updatedAt?.toMillis() || Date.now(),
        deletedAt: data.deletedAt?.toMillis() || null,
        isSynced: true,
        syncAction: null,
      });
    });

    if (remoteTransactions.length > 0) {
      // Resolve conflicts and update local DB
      await resolveAndMergeTransactions(remoteTransactions, currentUser.uid);
      result.syncedCount = remoteTransactions.length;
    }

    return result;
  } catch (error: any) {
    console.error('Fetch remote updates error:', error);
    return {
      ...result,
      success: false,
      errors: [error.message],
    };
  }
}

/**
 * Resolve conflicts between local and remote transactions
 * Strategy: Last-Write-Wins with Server Priority
 */
async function resolveAndMergeTransactions(
  remoteTransactions: Transaction[],
  uid: string
): Promise<void> {
  const localTransactions = await getTransactions(uid, { includeDeleted: true });
  const localMap = new Map(localTransactions.map(t => [t.id, t]));

  const toUpdate: Transaction[] = [];

  for (const remote of remoteTransactions) {
    const local = localMap.get(remote.id);

    if (!local) {
      // New transaction from server
      toUpdate.push(remote);
    } else if (local.isSynced) {
      // Local is synced, server is authoritative
      if (remote.updatedAt > local.updatedAt) {
        toUpdate.push(remote);
      }
    } else {
      // Local has pending changes
      if (remote.updatedAt > local.updatedAt) {
        // Server wins - server has newer data
        toUpdate.push(remote);
      }
      // Otherwise, keep local changes and let them sync later
    }
  }

  if (toUpdate.length > 0) {
    await bulkUpdateTransactions(toUpdate);
  }
}

// ============================================
// Initial Sync (After Login)
// ============================================

/**
 * Perform initial sync after login
 */
export async function performInitialSync(): Promise<SyncResult> {
  const result: SyncResult = {
    success: true,
    syncedCount: 0,
    failedCount: 0,
    errors: [],
  };

  try {
    const networkState = await checkNetworkStatus();
    if (!networkState.isConnected) {
      return {
        ...result,
        success: false,
        errors: ['Tidak ada koneksi internet untuk sinkronisasi awal'],
      };
    }

    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        ...result,
        success: false,
        errors: ['User tidak terautentikasi'],
      };
    }

    // Sync user data
    await syncUserData(currentUser.uid);

    // Fetch all transactions from server
    const fetchResult = await fetchRemoteUpdates();
    result.syncedCount += fetchResult.syncedCount;
    result.errors.push(...fetchResult.errors);

    // Push any local pending changes
    const pushResult = await syncPendingTransactions();
    result.syncedCount += pushResult.syncedCount;
    result.failedCount += pushResult.failedCount;
    result.errors.push(...pushResult.errors);

    result.success = result.failedCount === 0 && fetchResult.success && pushResult.success;
    return result;
  } catch (error: any) {
    console.error('Initial sync error:', error);
    return {
      ...result,
      success: false,
      errors: [error.message],
    };
  }
}

/**
 * Sync user data from Firebase to local
 */
async function syncUserData(uid: string): Promise<void> {
  try {
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, uid));
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      const user: User = {
        uid,
        email: data.email,
        fullName: data.fullName,
        createdAt: data.createdAt?.toMillis() || Date.now(),
        settings: data.settings,
        statistics: data.statistics,
      };
      
      await saveUser(user);
    }
  } catch (error) {
    console.error('Sync user data error:', error);
    throw error;
  }
}

// ============================================
// Sync Status & Utilities
// ============================================

/**
 * Get current sync status
 */
export async function getSyncStatus(): Promise<{
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: number | null;
}> {
  const pendingCount = await getSyncQueueCount();
  const networkState = await checkNetworkStatus();

  let status: SyncStatus = 'idle';
  
  if (!networkState.isConnected) {
    status = 'offline';
  } else if (pendingCount > 0) {
    status = 'syncing';
  }

  // Get last synced timestamp from user
  const currentUser = getCurrentFirebaseUser();
  let lastSyncedAt: number | null = null;
  
  if (currentUser) {
    const user = await getUser(currentUser.uid);
    // lastSyncedAt would be stored in user record
  }

  return {
    status,
    pendingCount,
    lastSyncedAt,
  };
}

/**
 * Force sync all data
 */
export async function forceSyncAll(): Promise<SyncResult> {
  // First push local changes
  const pushResult = await syncPendingTransactions();
  
  // Then fetch remote updates
  const fetchResult = await fetchRemoteUpdates();

  return {
    success: pushResult.success && fetchResult.success,
    syncedCount: pushResult.syncedCount + fetchResult.syncedCount,
    failedCount: pushResult.failedCount + fetchResult.failedCount,
    errors: [...pushResult.errors, ...fetchResult.errors],
  };
}

/**
 * Clear all pending sync items (use with caution)
 */
export async function clearPendingSync(): Promise<void> {
  await clearSyncQueue();
}

/**
 * Get pending sync count
 */
export async function getPendingSyncCount(): Promise<number> {
  return getSyncQueueCount();
}

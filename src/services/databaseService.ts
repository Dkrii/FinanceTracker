// ============================================
// SQLite Database Service
// ============================================
// Handles local database initialization, migrations, and CRUD operations

import * as SQLite from 'expo-sqlite';
import { 
  Transaction, 
  Category, 
  SyncQueueItem, 
  SyncAction,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  User,
  UserSettings,
  DEFAULT_USER_SETTINGS,
} from '../types';

const DATABASE_NAME = 'finance_tracker.db';
const DATABASE_VERSION = 1;

let db: SQLite.SQLiteDatabase | null = null;

// ============================================
// Database Initialization
// ============================================

/**
 * Initialize the SQLite database
 */
export async function initDatabase(): Promise<void> {
  try {
    db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    
    // Enable foreign keys
    await db.execAsync('PRAGMA foreign_keys = ON;');
    
    // Create tables
    await createTables();
    
    // Run migrations if needed
    await runMigrations();
    
    // Seed default categories
    await seedDefaultCategories();
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

/**
 * Get database instance
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Close database connection
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}

// ============================================
// Table Creation
// ============================================

async function createTables(): Promise<void> {
  const database = getDatabase();
  
  await database.execAsync(`
    -- Users table (cached from Firebase)
    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT,
      settings_json TEXT,
      statistics_json TEXT,
      created_at INTEGER,
      last_synced_at INTEGER
    );

    -- Transactions table
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
      category TEXT NOT NULL,
      category_icon TEXT,
      note TEXT DEFAULT '',
      date INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      is_synced INTEGER DEFAULT 0,
      sync_action TEXT CHECK(sync_action IN ('create', 'update', 'delete', NULL))
    );

    -- Categories table
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
      color TEXT,
      is_custom INTEGER DEFAULT 0,
      is_synced INTEGER DEFAULT 1
    );

    -- Sync queue for pending operations
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name TEXT NOT NULL,
      record_id TEXT NOT NULL,
      action TEXT CHECK(action IN ('create', 'update', 'delete')) NOT NULL,
      payload_json TEXT,
      created_at INTEGER NOT NULL,
      retry_count INTEGER DEFAULT 0,
      last_error TEXT
    );

    -- Database version tracking
    CREATE TABLE IF NOT EXISTS db_version (
      version INTEGER PRIMARY KEY
    );

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_transactions_uid ON transactions(uid);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    CREATE INDEX IF NOT EXISTS idx_transactions_sync ON transactions(is_synced);
    CREATE INDEX IF NOT EXISTS idx_transactions_deleted ON transactions(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_categories_uid ON categories(uid);
    CREATE INDEX IF NOT EXISTS idx_categories_type ON categories(type);
    CREATE INDEX IF NOT EXISTS idx_sync_queue_pending ON sync_queue(retry_count);
  `);
}

// ============================================
// Migrations
// ============================================

async function runMigrations(): Promise<void> {
  const database = getDatabase();
  
  // Get current version
  const result = await database.getFirstAsync<{ version: number }>(
    'SELECT version FROM db_version ORDER BY version DESC LIMIT 1'
  );
  
  const currentVersion = result?.version || 0;
  
  if (currentVersion < DATABASE_VERSION) {
    // Run migrations based on version
    // Add migration logic here as needed
    
    // Update version
    await database.runAsync(
      'INSERT OR REPLACE INTO db_version (version) VALUES (?)',
      DATABASE_VERSION
    );
  }
}

// ============================================
// Seed Default Data
// ============================================

async function seedDefaultCategories(): Promise<void> {
  const database = getDatabase();
  
  // Check if categories already exist
  const existingCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categories WHERE uid = ?',
    'system'
  );
  
  if (existingCount && existingCount.count > 0) {
    return; // Already seeded
  }
  
  // Insert expense categories
  for (const category of DEFAULT_EXPENSE_CATEGORIES) {
    await database.runAsync(
      `INSERT OR IGNORE INTO categories (id, uid, name, icon, type, color, is_custom, is_synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      category.id, 'system', category.name, category.icon, category.type, category.color, 0, 1
    );
  }
  
  // Insert income categories
  for (const category of DEFAULT_INCOME_CATEGORIES) {
    await database.runAsync(
      `INSERT OR IGNORE INTO categories (id, uid, name, icon, type, color, is_custom, is_synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      category.id, 'system', category.name, category.icon, category.type, category.color, 0, 1
    );
  }
}

// ============================================
// User Operations
// ============================================

export async function saveUser(user: User): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    `INSERT OR REPLACE INTO users (uid, email, full_name, settings_json, statistics_json, created_at, last_synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    user.uid,
    user.email,
    user.fullName,
    JSON.stringify(user.settings),
    JSON.stringify(user.statistics || null),
    user.createdAt,
    Date.now()
  );
}

export async function getUser(uid: string): Promise<User | null> {
  const database = getDatabase();
  
  const result = await database.getFirstAsync<{
    uid: string;
    email: string;
    full_name: string;
    settings_json: string;
    statistics_json: string | null;
    created_at: number;
    last_synced_at: number;
  }>(
    'SELECT * FROM users WHERE uid = ?',
    uid
  );
  
  if (!result) return null;
  
  return {
    uid: result.uid,
    email: result.email,
    fullName: result.full_name,
    settings: result.settings_json ? JSON.parse(result.settings_json) : DEFAULT_USER_SETTINGS,
    statistics: result.statistics_json ? JSON.parse(result.statistics_json) : undefined,
    createdAt: result.created_at,
  };
}

export async function updateUserSettings(uid: string, settings: Partial<UserSettings>): Promise<void> {
  const database = getDatabase();
  
  const currentUser = await getUser(uid);
  if (!currentUser) throw new Error('User not found');
  
  const newSettings = { ...currentUser.settings, ...settings };
  
  await database.runAsync(
    'UPDATE users SET settings_json = ? WHERE uid = ?',
    JSON.stringify(newSettings),
    uid
  );
}

export async function deleteUserData(uid: string): Promise<void> {
  const database = getDatabase();
  
  await database.execAsync(`
    DELETE FROM transactions WHERE uid = '${uid}';
    DELETE FROM categories WHERE uid = '${uid}';
    DELETE FROM sync_queue WHERE record_id LIKE '${uid}%';
    DELETE FROM users WHERE uid = '${uid}';
  `);
}

// ============================================
// Transaction Operations
// ============================================

export async function insertTransaction(transaction: Transaction): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    `INSERT INTO transactions 
     (id, uid, title, amount, type, category, category_icon, note, date, created_at, updated_at, deleted_at, is_synced, sync_action)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    transaction.id,
    transaction.uid,
    transaction.title,
    transaction.amount,
    transaction.type,
    transaction.category,
    transaction.categoryIcon,
    transaction.note,
    transaction.date,
    transaction.createdAt,
    transaction.updatedAt,
    transaction.deletedAt,
    transaction.isSynced ? 1 : 0,
    transaction.syncAction
  );
}

export async function updateTransaction(transaction: Partial<Transaction> & { id: string }): Promise<void> {
  const database = getDatabase();
  
  const fields: string[] = [];
  const values: any[] = [];
  
  if (transaction.title !== undefined) {
    fields.push('title = ?');
    values.push(transaction.title);
  }
  if (transaction.amount !== undefined) {
    fields.push('amount = ?');
    values.push(transaction.amount);
  }
  if (transaction.type !== undefined) {
    fields.push('type = ?');
    values.push(transaction.type);
  }
  if (transaction.category !== undefined) {
    fields.push('category = ?');
    values.push(transaction.category);
  }
  if (transaction.categoryIcon !== undefined) {
    fields.push('category_icon = ?');
    values.push(transaction.categoryIcon);
  }
  if (transaction.note !== undefined) {
    fields.push('note = ?');
    values.push(transaction.note);
  }
  if (transaction.date !== undefined) {
    fields.push('date = ?');
    values.push(transaction.date);
  }
  if (transaction.deletedAt !== undefined) {
    fields.push('deleted_at = ?');
    values.push(transaction.deletedAt);
  }
  if (transaction.isSynced !== undefined) {
    fields.push('is_synced = ?');
    values.push(transaction.isSynced ? 1 : 0);
  }
  if (transaction.syncAction !== undefined) {
    fields.push('sync_action = ?');
    values.push(transaction.syncAction);
  }
  
  // Always update updated_at
  fields.push('updated_at = ?');
  values.push(Date.now());
  
  values.push(transaction.id);
  
  await database.runAsync(
    `UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`,
    ...values
  );
}

export async function getTransaction(id: string): Promise<Transaction | null> {
  const database = getDatabase();
  
  const result = await database.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ?',
    id
  );
  
  return result ? mapRowToTransaction(result) : null;
}

export async function getTransactions(
  uid: string,
  options: {
    type?: 'income' | 'expense';
    startDate?: number;
    endDate?: number;
    category?: string;
    searchQuery?: string;
    limit?: number;
    offset?: number;
    includeDeleted?: boolean;
  } = {}
): Promise<Transaction[]> {
  const database = getDatabase();
  
  let query = 'SELECT * FROM transactions WHERE uid = ?';
  const params: any[] = [uid];
  
  if (!options.includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }
  
  if (options.type) {
    query += ' AND type = ?';
    params.push(options.type);
  }
  
  if (options.startDate) {
    query += ' AND date >= ?';
    params.push(options.startDate);
  }
  
  if (options.endDate) {
    query += ' AND date <= ?';
    params.push(options.endDate);
  }
  
  if (options.category) {
    query += ' AND category = ?';
    params.push(options.category);
  }
  
  if (options.searchQuery) {
    query += ' AND title LIKE ?';
    params.push(`%${options.searchQuery}%`);
  }
  
  query += ' ORDER BY date DESC';
  
  if (options.limit) {
    query += ' LIMIT ?';
    params.push(options.limit);
    
    if (options.offset) {
      query += ' OFFSET ?';
      params.push(options.offset);
    }
  }
  
  const results = await database.getAllAsync<TransactionRow>(query, ...params);
  return results.map(mapRowToTransaction);
}

export async function getUnsyncedTransactions(uid: string): Promise<Transaction[]> {
  const database = getDatabase();
  
  const results = await database.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE uid = ? AND is_synced = 0',
    uid
  );
  
  return results.map(mapRowToTransaction);
}

export async function markTransactionSynced(id: string): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    'UPDATE transactions SET is_synced = 1, sync_action = NULL WHERE id = ?',
    id
  );
}

export async function softDeleteTransaction(id: string): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    'UPDATE transactions SET deleted_at = ?, updated_at = ?, is_synced = 0, sync_action = ? WHERE id = ?',
    Date.now(),
    Date.now(),
    'delete',
    id
  );
}

// ============================================
// Category Operations
// ============================================

export async function getCategories(
  type?: 'income' | 'expense',
  uid?: string
): Promise<Category[]> {
  const database = getDatabase();
  
  let query = 'SELECT * FROM categories WHERE (uid = ? OR uid = ?)';
  const params: any[] = ['system', uid || ''];
  
  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }
  
  query += ' ORDER BY is_custom ASC, name ASC';
  
  const results = await database.getAllAsync<CategoryRow>(query, ...params);
  return results.map(mapRowToCategory);
}

export async function insertCategory(category: Category): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    `INSERT INTO categories (id, uid, name, icon, type, color, is_custom, is_synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    category.id,
    category.uid,
    category.name,
    category.icon,
    category.type,
    category.color,
    category.isCustom ? 1 : 0,
    category.isSynced ? 1 : 0
  );
}

// ============================================
// Sync Queue Operations
// ============================================

export async function addToSyncQueue(
  tableName: string,
  recordId: string,
  action: SyncAction,
  payload: object
): Promise<void> {
  const database = getDatabase();
  
  await database.runAsync(
    `INSERT INTO sync_queue (table_name, record_id, action, payload_json, created_at, retry_count)
     VALUES (?, ?, ?, ?, ?, 0)`,
    tableName,
    recordId,
    action,
    JSON.stringify(payload),
    Date.now()
  );
}

export async function getSyncQueue(maxRetries: number = 3): Promise<SyncQueueItem[]> {
  const database = getDatabase();
  
  const results = await database.getAllAsync<{
    id: number;
    table_name: string;
    record_id: string;
    action: SyncAction;
    payload_json: string;
    created_at: number;
    retry_count: number;
    last_error: string | null;
  }>(
    'SELECT * FROM sync_queue WHERE retry_count < ? ORDER BY created_at ASC',
    maxRetries
  );
  
  return results.map(row => ({
    id: row.id,
    tableName: row.table_name,
    recordId: row.record_id,
    action: row.action,
    payload: row.payload_json,
    createdAt: row.created_at,
    retryCount: row.retry_count,
    lastError: row.last_error,
  }));
}

export async function removeSyncQueueItem(id: number): Promise<void> {
  const database = getDatabase();
  await database.runAsync('DELETE FROM sync_queue WHERE id = ?', id);
}

export async function updateSyncQueueRetry(id: number, error: string): Promise<void> {
  const database = getDatabase();
  await database.runAsync(
    'UPDATE sync_queue SET retry_count = retry_count + 1, last_error = ? WHERE id = ?',
    error,
    id
  );
}

export async function clearSyncQueue(): Promise<void> {
  const database = getDatabase();
  await database.runAsync('DELETE FROM sync_queue');
}

export async function getSyncQueueCount(): Promise<number> {
  const database = getDatabase();
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM sync_queue WHERE retry_count < 3'
  );
  return result?.count || 0;
}

// ============================================
// Bulk Operations for Sync
// ============================================

export async function bulkInsertTransactions(transactions: Transaction[]): Promise<void> {
  const database = getDatabase();
  
  await database.withTransactionAsync(async () => {
    for (const transaction of transactions) {
      await insertTransaction(transaction);
    }
  });
}

export async function bulkUpdateTransactions(transactions: Transaction[]): Promise<void> {
  const database = getDatabase();
  
  await database.withTransactionAsync(async () => {
    for (const transaction of transactions) {
      await database.runAsync(
        `INSERT OR REPLACE INTO transactions 
         (id, uid, title, amount, type, category, category_icon, note, date, created_at, updated_at, deleted_at, is_synced, sync_action)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        transaction.id,
        transaction.uid,
        transaction.title,
        transaction.amount,
        transaction.type,
        transaction.category,
        transaction.categoryIcon,
        transaction.note,
        transaction.date,
        transaction.createdAt,
        transaction.updatedAt,
        transaction.deletedAt,
        1, // Mark as synced since coming from server
        null
      );
    }
  });
}

// ============================================
// Helper Types & Functions
// ============================================

interface TransactionRow {
  id: string;
  uid: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  category_icon: string;
  note: string;
  date: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  is_synced: number;
  sync_action: SyncAction | null;
}

interface CategoryRow {
  id: string;
  uid: string;
  name: string;
  icon: string;
  type: 'income' | 'expense';
  color: string;
  is_custom: number;
  is_synced: number;
}

function mapRowToTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    uid: row.uid,
    title: row.title,
    amount: row.amount,
    type: row.type,
    category: row.category,
    categoryIcon: row.category_icon,
    note: row.note,
    date: row.date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    isSynced: row.is_synced === 1,
    syncAction: row.sync_action,
  };
}

function mapRowToCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    uid: row.uid,
    name: row.name,
    icon: row.icon,
    type: row.type,
    color: row.color,
    isCustom: row.is_custom === 1,
    isSynced: row.is_synced === 1,
  };
}

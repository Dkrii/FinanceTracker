// ============================================
// Cloud Functions for Finance Tracker
// ============================================
// This file contains Cloud Functions that should be deployed to Firebase
// Deploy with: firebase deploy --only functions
//
// Setup:
// 1. Install Firebase CLI: npm install -g firebase-tools
// 2. Initialize functions: firebase init functions
// 3. Copy this code to functions/src/index.ts
// 4. Deploy: firebase deploy --only functions

/*
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

// ============================================
// Types
// ============================================

interface Transaction {
  uid: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: admin.firestore.Timestamp;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  deletedAt: admin.firestore.Timestamp | null;
}

interface UserStatistics {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  lastUpdated: admin.firestore.Timestamp;
}

// ============================================
// 1. Update User Statistics on Transaction Change
// ============================================
// Triggered when a transaction is created, updated, or deleted

export const onTransactionWrite = functions.firestore
  .document('transactions/{transactionId}')
  .onWrite(async (change, context) => {
    const beforeData = change.before.exists ? change.before.data() as Transaction : null;
    const afterData = change.after.exists ? change.after.data() as Transaction : null;
    
    // Get user ID
    const uid = afterData?.uid || beforeData?.uid;
    if (!uid) {
      console.error('No user ID found');
      return;
    }
    
    try {
      // Recalculate user statistics
      await updateUserStatistics(uid);
    } catch (error) {
      console.error('Error updating user statistics:', error);
    }
  });

// ============================================
// 2. Calculate and Update User Statistics
// ============================================

async function updateUserStatistics(uid: string): Promise<void> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  // Get all user transactions
  const transactionsSnapshot = await db
    .collection('transactions')
    .where('uid', '==', uid)
    .where('deletedAt', '==', null)
    .get();
  
  let totalIncome = 0;
  let totalExpense = 0;
  let monthlyIncome = 0;
  let monthlyExpense = 0;
  
  transactionsSnapshot.forEach(doc => {
    const data = doc.data() as Transaction;
    const transactionDate = data.date.toDate();
    
    if (data.type === 'income') {
      totalIncome += data.amount;
      if (transactionDate >= startOfMonth && transactionDate <= endOfMonth) {
        monthlyIncome += data.amount;
      }
    } else {
      totalExpense += data.amount;
      if (transactionDate >= startOfMonth && transactionDate <= endOfMonth) {
        monthlyExpense += data.amount;
      }
    }
  });
  
  const statistics: UserStatistics = {
    totalBalance: totalIncome - totalExpense,
    monthlyIncome,
    monthlyExpense,
    lastUpdated: admin.firestore.Timestamp.now(),
  };
  
  // Update user document with statistics
  await db.collection('users').doc(uid).update({
    statistics,
  });
}

// ============================================
// 3. Scheduled Monthly Report Generation
// ============================================
// Runs at midnight on the first day of each month

export const generateMonthlyReports = functions.pubsub
  .schedule('0 0 1 * *')  // At 00:00 on day 1 of each month
  .timeZone('Asia/Jakarta')
  .onRun(async (context) => {
    try {
      // Get all users
      const usersSnapshot = await db.collection('users').get();
      
      for (const userDoc of usersSnapshot.docs) {
        const uid = userDoc.id;
        await updateUserStatistics(uid);
      }
      
      console.log(`Monthly reports generated for ${usersSnapshot.size} users`);
    } catch (error) {
      console.error('Error generating monthly reports:', error);
    }
  });

// ============================================
// 4. Clean up deleted transactions
// ============================================
// Runs daily to permanently delete soft-deleted transactions older than 30 days

export const cleanupDeletedTransactions = functions.pubsub
  .schedule('0 2 * * *')  // At 02:00 every day
  .timeZone('Asia/Jakarta')
  .onRun(async (context) => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const deletedTransactionsSnapshot = await db
        .collection('transactions')
        .where('deletedAt', '!=', null)
        .where('deletedAt', '<', admin.firestore.Timestamp.fromDate(thirtyDaysAgo))
        .get();
      
      const batch = db.batch();
      deletedTransactionsSnapshot.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log(`Cleaned up ${deletedTransactionsSnapshot.size} deleted transactions`);
    } catch (error) {
      console.error('Error cleaning up deleted transactions:', error);
    }
  });

// ============================================
// 5. On User Delete - Clean up all user data
// ============================================

export const onUserDelete = functions.auth.user().onDelete(async (user) => {
  const uid = user.uid;
  
  try {
    // Delete all user transactions
    const transactionsSnapshot = await db
      .collection('transactions')
      .where('uid', '==', uid)
      .get();
    
    const batch = db.batch();
    transactionsSnapshot.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    // Delete user categories
    const categoriesSnapshot = await db
      .collection('categories')
      .where('uid', '==', uid)
      .get();
    
    categoriesSnapshot.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    // Delete user document
    batch.delete(db.collection('users').doc(uid));
    
    await batch.commit();
    console.log(`Cleaned up all data for user ${uid}`);
  } catch (error) {
    console.error(`Error cleaning up user ${uid}:`, error);
  }
});

// ============================================
// 6. Get Category Statistics (Callable Function)
// ============================================

export const getCategoryStatistics = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }
  
  const uid = context.auth.uid;
  const { year, month } = data;
  
  try {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    
    const transactionsSnapshot = await db
      .collection('transactions')
      .where('uid', '==', uid)
      .where('type', '==', 'expense')
      .where('date', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .where('date', '<=', admin.firestore.Timestamp.fromDate(endDate))
      .where('deletedAt', '==', null)
      .get();
    
    const categoryTotals: Record<string, number> = {};
    let totalExpense = 0;
    
    transactionsSnapshot.forEach(doc => {
      const data = doc.data() as Transaction;
      categoryTotals[data.category] = (categoryTotals[data.category] || 0) + data.amount;
      totalExpense += data.amount;
    });
    
    const categories = Object.entries(categoryTotals).map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
    }));
    
    return {
      totalExpense,
      categories: categories.sort((a, b) => b.amount - a.amount),
    };
  } catch (error) {
    console.error('Error getting category statistics:', error);
    throw new functions.https.HttpsError('internal', 'Failed to get statistics');
  }
});
*/

// Export for reference
export const CLOUD_FUNCTIONS_DESCRIPTION = `
Firebase Cloud Functions for Finance Tracker:

1. onTransactionWrite
   - Triggers when a transaction is created, updated, or deleted
   - Automatically updates user statistics (totalBalance, monthlyIncome, monthlyExpense)

2. generateMonthlyReports
   - Scheduled function that runs at midnight on the 1st of each month
   - Recalculates statistics for all users

3. cleanupDeletedTransactions
   - Scheduled function that runs daily at 2 AM
   - Permanently deletes soft-deleted transactions older than 30 days

4. onUserDelete
   - Triggers when a user account is deleted
   - Cleans up all associated data (transactions, categories, user document)

5. getCategoryStatistics
   - Callable function for getting category breakdown
   - Returns expense categories with amounts and percentages for a given month

Setup Instructions:
1. Initialize Firebase Functions: firebase init functions
2. Copy the code to functions/src/index.ts
3. Install dependencies: cd functions && npm install
4. Deploy: firebase deploy --only functions
`;

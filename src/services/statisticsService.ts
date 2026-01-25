// ============================================
// Statistics Service
// ============================================
// Handles financial analytics and statistics calculations

import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  subMonths,
  format,
  getDay,
  eachDayOfInterval,
  isSameDay,
} from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { getTransactions } from './databaseService';
import { getCurrentFirebaseUser } from './authService';
import {
  Transaction,
  CategoryStat,
  MonthlyStats,
  DailySpending,
  StatisticsSummary,
  ApiResponse,
} from '../types';
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from '../types';

// ============================================
// Main Statistics Functions
// ============================================

/**
 * Get complete statistics summary for dashboard
 */
export async function getStatisticsSummary(): Promise<ApiResponse<StatisticsSummary>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const now = new Date();
    const monthStart = startOfMonth(now).getTime();
    const monthEnd = endOfMonth(now).getTime();

    // Get all transactions
    const allTransactions = await getTransactions(currentUser.uid);
    
    // Get current month transactions
    const monthTransactions = allTransactions.filter(
      (t) => t.date >= monthStart && t.date <= monthEnd
    );

    // Calculate totals
    const totalIncome = calculateTotal(allTransactions, 'income');
    const totalExpense = calculateTotal(allTransactions, 'expense');
    const totalBalance = totalIncome - totalExpense;

    // Calculate monthly stats
    const monthlyStats = calculateMonthlyStats(monthTransactions, now);

    // Calculate weekly spending
    const weeklySpending = await calculateWeeklySpending(currentUser.uid);

    // Get top spending categories
    const topCategories = getTopCategories(monthTransactions, 5);

    return {
      success: true,
      data: {
        totalBalance,
        totalIncome,
        totalExpense,
        monthlyStats,
        weeklySpending,
        topCategories,
      },
    };
  } catch (error: any) {
    console.error('Get statistics summary error:', error);
    return {
      success: false,
      error: 'Gagal mengambil statistik',
    };
  }
}

/**
 * Get monthly statistics for a specific month
 */
export async function getMonthlyStatistics(
  year: number,
  month: number // 1-12
): Promise<ApiResponse<MonthlyStats>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const targetDate = new Date(year, month - 1, 1);
    const monthStart = startOfMonth(targetDate).getTime();
    const monthEnd = endOfMonth(targetDate).getTime();

    const transactions = await getTransactions(currentUser.uid, {
      startDate: monthStart,
      endDate: monthEnd,
    });

    const stats = calculateMonthlyStats(transactions, targetDate);

    return {
      success: true,
      data: stats,
    };
  } catch (error: any) {
    console.error('Get monthly statistics error:', error);
    return {
      success: false,
      error: 'Gagal mengambil statistik bulanan',
    };
  }
}

/**
 * Get statistics for the last N months (for trends)
 */
export async function getMonthlyTrend(
  months: number = 6
): Promise<ApiResponse<MonthlyStats[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const trends: MonthlyStats[] = [];
    const now = new Date();

    for (let i = 0; i < months; i++) {
      const targetDate = subMonths(now, i);
      const monthStart = startOfMonth(targetDate).getTime();
      const monthEnd = endOfMonth(targetDate).getTime();

      const transactions = await getTransactions(currentUser.uid, {
        startDate: monthStart,
        endDate: monthEnd,
      });

      trends.push(calculateMonthlyStats(transactions, targetDate));
    }

    return {
      success: true,
      data: trends.reverse(), // Oldest first
    };
  } catch (error: any) {
    console.error('Get monthly trend error:', error);
    return {
      success: false,
      error: 'Gagal mengambil tren bulanan',
    };
  }
}

/**
 * Get category breakdown for expenses
 */
export async function getCategoryBreakdown(
  year?: number,
  month?: number // 1-12
): Promise<ApiResponse<CategoryStat[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    let transactions: Transaction[];

    if (year && month) {
      const targetDate = new Date(year, month - 1, 1);
      const monthStart = startOfMonth(targetDate).getTime();
      const monthEnd = endOfMonth(targetDate).getTime();

      transactions = await getTransactions(currentUser.uid, {
        startDate: monthStart,
        endDate: monthEnd,
        type: 'expense',
      });
    } else {
      transactions = await getTransactions(currentUser.uid, {
        type: 'expense',
      });
    }

    const categoryStats = calculateCategoryStats(transactions);

    return {
      success: true,
      data: categoryStats,
    };
  } catch (error: any) {
    console.error('Get category breakdown error:', error);
    return {
      success: false,
      error: 'Gagal mengambil breakdown kategori',
    };
  }
}

/**
 * Get weekly spending for chart
 */
export async function getWeeklySpending(): Promise<ApiResponse<DailySpending[]>> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const weeklySpending = await calculateWeeklySpending(currentUser.uid);

    return {
      success: true,
      data: weeklySpending,
    };
  } catch (error: any) {
    console.error('Get weekly spending error:', error);
    return {
      success: false,
      error: 'Gagal mengambil pengeluaran mingguan',
    };
  }
}

/**
 * Get balance summary (total income, expense, balance)
 */
export async function getBalanceSummary(): Promise<
  ApiResponse<{
    totalBalance: number;
    totalIncome: number;
    totalExpense: number;
    monthlyIncome: number;
    monthlyExpense: number;
  }>
> {
  try {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'User tidak terautentikasi',
      };
    }

    const now = new Date();
    const monthStart = startOfMonth(now).getTime();
    const monthEnd = endOfMonth(now).getTime();

    // Get all transactions
    const allTransactions = await getTransactions(currentUser.uid);

    // Get current month transactions
    const monthTransactions = allTransactions.filter(
      (t) => t.date >= monthStart && t.date <= monthEnd
    );

    const totalIncome = calculateTotal(allTransactions, 'income');
    const totalExpense = calculateTotal(allTransactions, 'expense');
    const monthlyIncome = calculateTotal(monthTransactions, 'income');
    const monthlyExpense = calculateTotal(monthTransactions, 'expense');

    return {
      success: true,
      data: {
        totalBalance: totalIncome - totalExpense,
        totalIncome,
        totalExpense,
        monthlyIncome,
        monthlyExpense,
      },
    };
  } catch (error: any) {
    console.error('Get balance summary error:', error);
    return {
      success: false,
      error: 'Gagal mengambil ringkasan saldo',
    };
  }
}

// ============================================
// Helper Calculation Functions
// ============================================

/**
 * Calculate total for income or expense
 */
function calculateTotal(
  transactions: Transaction[],
  type: 'income' | 'expense'
): number {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate monthly stats from transactions
 */
function calculateMonthlyStats(
  transactions: Transaction[],
  date: Date
): MonthlyStats {
  const totalIncome = calculateTotal(transactions, 'income');
  const totalExpense = calculateTotal(transactions, 'expense');
  const expenseTransactions = transactions.filter((t) => t.type === 'expense');

  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    categoryBreakdown: calculateCategoryStats(expenseTransactions),
  };
}

/**
 * Calculate category statistics
 */
function calculateCategoryStats(transactions: Transaction[]): CategoryStat[] {
  const categoryMap = new Map<string, { amount: number; count: number; icon: string }>();
  const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);

  // Group by category
  for (const transaction of transactions) {
    const existing = categoryMap.get(transaction.category);
    if (existing) {
      existing.amount += transaction.amount;
      existing.count++;
    } else {
      categoryMap.set(transaction.category, {
        amount: transaction.amount,
        count: 1,
        icon: transaction.categoryIcon,
      });
    }
  }

  // Convert to array and calculate percentages
  const stats: CategoryStat[] = [];
  const allCategories = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES];

  categoryMap.forEach((data, categoryName) => {
    const categoryDef = allCategories.find((c) => c.name === categoryName);
    
    stats.push({
      id: categoryDef?.id || categoryName,
      name: categoryName,
      icon: data.icon,
      amount: data.amount,
      percentage: totalAmount > 0 ? (data.amount / totalAmount) * 100 : 0,
      color: categoryDef?.color || '#B8B8B8',
      transactionCount: data.count,
    });
  });

  // Sort by amount descending
  return stats.sort((a, b) => b.amount - a.amount);
}

/**
 * Get top N spending categories
 */
function getTopCategories(
  transactions: Transaction[],
  limit: number = 5
): CategoryStat[] {
  const expenseTransactions = transactions.filter((t) => t.type === 'expense');
  const stats = calculateCategoryStats(expenseTransactions);
  return stats.slice(0, limit);
}

/**
 * Calculate weekly spending (last 7 days)
 */
async function calculateWeeklySpending(uid: string): Promise<DailySpending[]> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 0 }); // Sunday
  const weekEnd = endOfWeek(now, { weekStartsOn: 0 });

  const transactions = await getTransactions(uid, {
    startDate: weekStart.getTime(),
    endDate: weekEnd.getTime(),
    type: 'expense',
  });

  // Create array for each day of the week
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  
  const weeklySpending: DailySpending[] = days.map((day) => {
    const dayTransactions = transactions.filter((t) =>
      isSameDay(new Date(t.date), day)
    );
    const totalAmount = dayTransactions.reduce((sum, t) => sum + t.amount, 0);

    return {
      date: format(day, 'yyyy-MM-dd'),
      amount: totalAmount,
      dayOfWeek: getDay(day),
    };
  });

  return weeklySpending;
}

// ============================================
// Formatting Helpers
// ============================================

/**
 * Format month name in Indonesian
 */
export function formatMonthName(month: number, year: number): string {
  const date = new Date(year, month - 1, 1);
  return format(date, 'MMMM yyyy', { locale: localeId });
}

/**
 * Get Indonesian day abbreviations
 */
export function getDayAbbreviations(): string[] {
  // Indonesian: Minggu, Senin, Selasa, Rabu, Kamis, Jumat, Sabtu
  return ['M', 'S', 'S', 'R', 'K', 'J', 'S'];
}

/**
 * Format currency in Indonesian Rupiah
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format percentage
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
}

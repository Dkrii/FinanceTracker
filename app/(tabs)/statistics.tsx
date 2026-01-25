import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, RefreshControl, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatRupiah } from '@/src/utils';
import { useTransactionStore } from '@/src/stores/transactionStore';
import { getMonthlyStatistics } from '@/src/services/statisticsService';
import { MonthlyStats } from '@/src/types';
import { format, startOfMonth, endOfMonth, subMonths, addMonths, getYear, getMonth } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

// Category colors for visualization
const CATEGORY_COLORS: Record<string, string> = {
  'Makanan': '#FF6B6B',
  'Transport': '#4ECDC4',
  'Belanja': '#45B7D1',
  'Tagihan': '#96CEB4',
  'Hiburan': '#FFEAA7',
  'Kesehatan': '#DDA0DD',
  'Pendidikan': '#98D8C8',
  'Gaji': '#13ECA4',
  'Bisnis': '#00D4AA',
  'Hadiah': '#7FDBCA',
  'Investasi': '#5DADE2',
  'Lainnya': '#B8B8B8',
};

export default function StatisticsScreen() {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats | null>(null);
  const [isLoadingMonth, setIsLoadingMonth] = useState(false);
  
  const {
    statistics,
    monthlyExpense,
    monthlyIncome,
    isLoading,
    loadStatistics,
    loadBalanceSummary,
  } = useTransactionStore();

  // Load statistics for selected month
  const loadMonthStatistics = useCallback(async (date: Date) => {
    setIsLoadingMonth(true);
    try {
      const year = getYear(date);
      const month = getMonth(date) + 1; // getMonth returns 0-11, API expects 1-12
      const result = await getMonthlyStatistics(year, month);
      if (result.success && result.data) {
        setMonthlyStats(result.data);
      }
    } catch (error) {
      console.error('Error loading month statistics:', error);
    } finally {
      setIsLoadingMonth(false);
    }
  }, []);

  // Load statistics on mount
  useEffect(() => {
    loadStatistics();
    loadBalanceSummary();
  }, []);

  // Load statistics when selected month changes
  useEffect(() => {
    loadMonthStatistics(selectedMonth);
  }, [selectedMonth, loadMonthStatistics]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadStatistics(),
        loadBalanceSummary(),
        loadMonthStatistics(selectedMonth),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [selectedMonth, loadMonthStatistics]);

  // Navigate months
  const goToPreviousMonth = () => {
    setSelectedMonth(prev => subMonths(prev, 1));
  };

  const goToNextMonth = () => {
    const next = addMonths(selectedMonth, 1);
    if (next <= new Date()) {
      setSelectedMonth(next);
    }
  };

  // Format period display
  const periodDisplay = format(selectedMonth, 'MMMM yyyy', { locale: idLocale });

  // Calculate category statistics from selected month data
  const categoryStats = monthlyStats?.categoryBreakdown || [];
  const totalExpense = categoryStats.reduce((sum, cat) => sum + cat.amount, 0);

  // Get monthly totals from selected month statistics
  const displayMonthlyIncome = monthlyStats?.totalIncome ?? 0;
  const displayMonthlyExpense = monthlyStats?.totalExpense ?? 0;

  // Calculate total transaction count from category stats
  const totalTransactionCount = categoryStats.reduce((sum, cat) => sum + (cat.transactionCount || 0), 0);

  // Prepare stats with percentages
  const statsWithPercentage = categoryStats.map(cat => ({
    ...cat,
    totalAmount: cat.amount,
    percentage: totalExpense > 0 ? Math.round((cat.amount / totalExpense) * 100) : 0,
    color: CATEGORY_COLORS[cat.name] || '#B8B8B8',
  })).sort((a, b) => b.amount - a.amount);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView 
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Statistik Keuangan</Text>
          <View style={styles.periodSelector}>
            <TouchableOpacity onPress={goToPreviousMonth} style={styles.periodArrow}>
              <Ionicons name="chevron-back" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.periodText}>{periodDisplay}</Text>
            <TouchableOpacity 
              onPress={goToNextMonth} 
              style={styles.periodArrow}
              disabled={addMonths(selectedMonth, 1) > new Date()}
            >
              <Ionicons 
                name="chevron-forward" 
                size={16} 
                color={addMonths(selectedMonth, 1) > new Date() ? Colors.borderDark : Colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryCards}>
          <View style={[styles.summaryCard, styles.incomeCard]}>
            <View style={styles.summaryIconContainer}>
              <Ionicons name="arrow-down" size={20} color={Colors.success} />
            </View>
            <Text style={styles.summaryCardLabel}>Pemasukan</Text>
            <Text style={[styles.summaryCardAmount, { color: Colors.success }]}>
              {formatRupiah(displayMonthlyIncome)}
            </Text>
          </View>
          
          <View style={[styles.summaryCard, styles.expenseCard]}>
            <View style={styles.summaryIconContainer}>
              <Ionicons name="arrow-up" size={20} color={Colors.expense} />
            </View>
            <Text style={styles.summaryCardLabel}>Pengeluaran</Text>
            <Text style={[styles.summaryCardAmount, { color: Colors.expense }]}>
              {formatRupiah(displayMonthlyExpense)}
            </Text>
          </View>
        </View>

        {/* Net Balance */}
        <View style={styles.netBalanceContainer}>
          <Text style={styles.netBalanceLabel}>Saldo Bersih Bulan Ini</Text>
          <Text style={[
            styles.netBalanceAmount,
            { color: displayMonthlyIncome - displayMonthlyExpense >= 0 ? Colors.success : Colors.expense }
          ]}>
            {displayMonthlyIncome - displayMonthlyExpense >= 0 ? '+' : ''}{formatRupiah(displayMonthlyIncome - displayMonthlyExpense)}
          </Text>
        </View>

        {/* Chart Container */}
        <View style={styles.chartContainer}>
          <View style={styles.pieParams}> 
             <View style={styles.pieCircle}>
                <View style={styles.pieInnerCircle}>
                    <Text style={styles.pieData}>{statsWithPercentage.length}</Text>
                    <Text style={styles.pieLabel}>Kategori</Text>
                </View>
             </View>
          </View>
        </View>

        {/* Category Breakdown */}
        <Text style={styles.sectionTitle}>Pengeluaran per Kategori</Text>
        
        {(isLoading || isLoadingMonth) && statsWithPercentage.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Memuat statistik...</Text>
          </View>
        ) : statsWithPercentage.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="pie-chart-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyText}>Belum ada data pengeluaran</Text>
            <Text style={styles.emptySubtext}>Tambahkan transaksi untuk melihat statistik</Text>
          </View>
        ) : (
          <View style={styles.statsList}>
            {statsWithPercentage.map((item, index) => (
              <View key={index} style={styles.statItem}>
                <View style={styles.statRow}>
                  <View style={styles.iconNameWrapper}>
                      <View style={[styles.dot, { backgroundColor: item.color }]} />
                      <Text style={styles.statName}>{item.name}</Text>
                      <Text style={styles.transactionCount}>({item.transactionCount})</Text>
                  </View>
                  <Text style={styles.statAmount}>{formatRupiah(item.amount)}</Text>
                </View>
                
                <View style={styles.progressBarBg}>
                  <View 
                      style={[
                          styles.progressBarFill, 
                          { width: `${item.percentage}%`, backgroundColor: item.color }
                      ]} 
                  />
                </View>
                
                <Text style={styles.percentageText}>{item.percentage}% dari total</Text>
              </View>
            ))}
          </View>
        )}

        {/* Statistics Summary */}
        {statistics && (
          <View style={styles.statsOverview}>
            <Text style={styles.sectionTitle}>Ringkasan</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statBoxValue}>{totalTransactionCount}</Text>
                <Text style={styles.statBoxLabel}>Total Transaksi</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statBoxValue}>
                  {statsWithPercentage.length > 0 ? statsWithPercentage[0].name : '-'}
                </Text>
                <Text style={styles.statBoxLabel}>Kategori Terbanyak</Text>
              </View>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  periodSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    gap: 4,
  },
  periodArrow: {
    padding: 4,
  },
  periodText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
    minWidth: 90,
    textAlign: 'center',
  },
  summaryCards: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  incomeCard: {},
  expenseCard: {},
  summaryIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  summaryCardAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  netBalanceContainer: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  netBalanceLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  netBalanceAmount: {
    fontSize: 28,
    fontWeight: '700',
  },
  chartContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  pieParams: {
    position: 'relative',
    width: 160,
    height: 160,
  },
  pieCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 12,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieInnerCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: Colors.backgroundDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieData: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 32,
  },
  pieLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 12,
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 4,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  statsList: {
    gap: 20,
  },
  statItem: {},
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconNameWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statName: {
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  transactionCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  statAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: Colors.surfaceDark,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentageText: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  statsOverview: {
    marginTop: 32,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  statBoxValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 4,
  },
  statBoxLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

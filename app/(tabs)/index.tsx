import React, { useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, RefreshControl, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatRupiah } from '@/src/utils';
import { Colors } from '@/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTransactionStore } from '@/src/stores/transactionStore';
import { useAuthStore } from '@/src/stores/authStore';
import { format, subDays, startOfDay, endOfDay, isToday } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  // Get data from stores
  const { user } = useAuthStore();
  const {
    recentTransactions,
    transactions,
    totalBalance,
    monthlyIncome,
    monthlyExpense,
    isLoading,
    loadRecentTransactions,
    loadBalanceSummary,
    loadTransactions,
    syncData,
  } = useTransactionStore();

  // Calculate weekly spending data for chart (last 7 days)
  const weeklyChartData = useMemo(() => {
    const today = new Date();
    const days = [];
    
    // Get day names in Indonesian (single letter)
    // M=Minggu, S=Senin, S=Selasa, R=Rabu, K=Kamis, J=Jumat, S=Sabtu
    const dayNames = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];
    
    for (let i = 6; i >= 0; i--) {
      const date = subDays(today, i);
      const dayStart = startOfDay(date).getTime();
      const dayEnd = endOfDay(date).getTime();
      
      // Sum expenses for this day
      const dayExpense = transactions
        .filter(t => t.type === 'expense' && t.date >= dayStart && t.date <= dayEnd)
        .reduce((sum, t) => sum + t.amount, 0);
      
      days.push({
        label: dayNames[date.getDay()],
        amount: dayExpense,
        isToday: isToday(date),
        date: date,
      });
    }
    
    // Calculate relative heights (max = 100%)
    const maxAmount = Math.max(...days.map(d => d.amount), 1);
    return days.map(d => ({
      ...d,
      height: d.amount > 0 ? Math.max((d.amount / maxAmount) * 100, 10) : 5,
    }));
  }, [transactions]);

  // Load data on mount
  useEffect(() => {
    loadRecentTransactions();
    loadBalanceSummary();
    loadTransactions();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadRecentTransactions(),
        loadBalanceSummary(),
        loadTransactions(),
        syncData(),
      ]);
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Get user initials
  const getUserInitials = () => {
    if (!user?.fullName) return 'U';
    return user.fullName
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Format date for display
  const formatTransactionDate = (timestamp: number) => {
    return format(new Date(timestamp), 'd MMM yyyy', { locale: idLocale });
  };

  // Navigate to transactions with filter
  const navigateToTransactions = (filter: 'income' | 'expense') => {
    router.push({
      pathname: '/(tabs)/transactions',
      params: { filter }
    });
  };

  // Navigate to transactions with specific date from chart
  const navigateToDateTransactions = (date: Date) => {
    router.push({
      pathname: '/(tabs)/transactions',
      params: { 
        filter: 'expense',
        selectedDate: date.getTime().toString()
      }
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>Selamat Datang,</Text>
            <Text style={styles.userName}>{user?.fullName || 'User'}</Text>
          </View>
          <TouchableOpacity style={styles.profileButton} onPress={() => router.push('/(tabs)/settings')}>
            <View style={styles.profileImagePlaceholder}>
              <Text style={styles.profileInitials}>{getUserInitials()}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <LinearGradient
          colors={[Colors.primaryDark, Colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <View>
            <Text style={styles.balanceLabel}>Total Saldo</Text>
            <Text style={styles.balanceAmount}>{formatRupiah(totalBalance)}</Text>
          </View>
          
          <View style={styles.balanceRow}>
            <TouchableOpacity style={styles.balanceItem} onPress={() => navigateToTransactions('income')} activeOpacity={0.7}>
              <View style={[styles.balanceIconData, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="arrow-down" size={16} color="#fff" />
              </View>
              <View>
                <Text style={styles.balanceItemLabel}>Pemasukan</Text>
                <Text style={styles.balanceItemValue}>{formatRupiah(monthlyIncome)}</Text>
              </View>
            </TouchableOpacity>
            
            <View style={styles.divider} />
            
            <TouchableOpacity style={styles.balanceItem} onPress={() => navigateToTransactions('expense')} activeOpacity={0.7}>
              <View style={[styles.balanceIconData, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="arrow-up" size={16} color="#fff" />
              </View>
              <View>
                <Text style={styles.balanceItemLabel}>Pengeluaran</Text>
                <Text style={styles.balanceItemValue}>{formatRupiah(monthlyExpense)}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Analytics Preview (Simplified Chart) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Analisis Pengeluaran</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/statistics')}>
             <Text style={styles.seeAllText}>Selengkapnya</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chartPlaceholder}>
             {/* Simple Bar Chart Visualization - Real Weekly Data */}
             <View style={styles.barChartContainer}>
                {weeklyChartData.map((day, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.barWrapper}
                      onPress={() => navigateToDateTransactions(day.date)}
                      activeOpacity={0.7}
                    >
                        <View style={[
                          styles.bar, 
                          { height: `${day.height}%` }, 
                          day.isToday && styles.activeBar
                        ]} />
                        <Text style={[styles.barLabel, day.isToday && styles.activeBarLabel]}>{day.label}</Text>
                    </TouchableOpacity>
                ))}
             </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transaksi Terakhir</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/transactions')}>
            <Text style={styles.seeAllText}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {isLoading && recentTransactions.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Memuat transaksi...</Text>
          </View>
        ) : recentTransactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyText}>Belum ada transaksi</Text>
            <TouchableOpacity 
              style={styles.addFirstButton}
              onPress={() => router.push('/(tabs)/add')}
            >
              <Text style={styles.addFirstButtonText}>Tambah Transaksi Pertama</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.transactionList}>
            {recentTransactions.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                style={styles.transactionItem}
                onPress={() => router.push({ pathname: '/(tabs)/transactions', params: { filter: item.type } })}
              >
                <View style={styles.transactionIconContainer}>
                  <Ionicons name={item.categoryIcon as any} size={24} color={Colors.primary} />
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionTitle}>{item.title}</Text>
                  <Text style={styles.transactionCategory}>{item.category} • {formatTransactionDate(item.date)}</Text>
                </View>
                <Text style={[
                  styles.transactionAmount, 
                  { color: item.type === 'expense' ? Colors.expense : Colors.success }
                ]}>
                  {item.type === 'expense' ? '-' : '+'}{formatRupiah(item.amount)}
                </Text>
              </TouchableOpacity>
            ))}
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
  scrollContent: {
    padding: 20,
    paddingBottom: 100, // Space for tab bar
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
    color: Colors.textSecondary,
    fontSize: 14,
    marginBottom: 16,
  },
  addFirstButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addFirstButtonText: {
    color: Colors.backgroundDark,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greetingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: Platform.select({ ios: 'System', android: 'sans-serif' }),
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceDark,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  profileImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitials: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 16,
  },
  balanceCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    // Shadow
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  balanceLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    marginVertical: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    marginTop: 16,
    alignItems: 'center',
  },
  balanceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceIconData: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  balanceItemLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  balanceItemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  seeAllText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  chartPlaceholder: {
    height: 180,
    backgroundColor: Colors.surfaceDark,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderDark,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: '100%',
    paddingTop: 10,
  },
  barWrapper: {
    alignItems: 'center',
    width: 24,
  },
  bar: {
    width: 12,
    backgroundColor: Colors.surfaceInput,
    borderRadius: 6,
    marginBottom: 8,
  },
  activeBar: {
    backgroundColor: Colors.primary,
  },
  barLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeBarLabel: {
    color: Colors.primary,
    fontWeight: '700',
  },
  transactionList: {
    gap: 16,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  transactionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(19, 236, 164, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  transactionCategory: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
});

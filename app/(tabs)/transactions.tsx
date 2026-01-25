import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity, RefreshControl, ActivityIndicator, Alert, Modal, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatRupiah } from '@/src/utils';
import { useTransactionStore } from '@/src/stores/transactionStore';
import { Transaction, TransactionFilter } from '@/src/types';
import { format, isToday, isYesterday, startOfDay, endOfDay } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';

const FILTERS: { label: string; value: TransactionFilter }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Pemasukan', value: 'income' },
  { label: 'Pengeluaran', value: 'expense' },
];

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: TransactionFilter; selectedDate?: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());
  
  const {
    transactions,
    filter,
    searchQuery,
    isLoading,
    loadTransactions,
    setFilter,
    setSearchQuery,
    removeTransaction,
    loadBalanceSummary,
    loadRecentTransactions,
  } = useTransactionStore();

  // Handle filter from navigation params
  useEffect(() => {
    if (params.filter && (params.filter === 'income' || params.filter === 'expense' || params.filter === 'all')) {
      setFilter(params.filter);
    }
  }, [params.filter]);

  // Handle date from navigation params
  useEffect(() => {
    if (params.selectedDate) {
      const date = new Date(parseInt(params.selectedDate));
      setSelectedDate(date);
      setTempDate(date);
    } else {
      setSelectedDate(null);
    }
  }, [params.selectedDate]);

  // Load transactions on mount
  useEffect(() => {
    loadTransactions();
  }, []);

  // Reload when filter changes
  useEffect(() => {
    loadTransactions();
  }, [filter]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadTransactions();
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Format date for display
  const formatTransactionDate = (timestamp: number) => {
    return format(new Date(timestamp), 'd MMM yyyy', { locale: idLocale });
  };

  // Filter transactions by selected date
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (!selectedDate) return true;
      const dateStart = startOfDay(selectedDate).getTime();
      const dateEnd = endOfDay(selectedDate).getTime();
      return t.date >= dateStart && t.date <= dateEnd;
    });
  }, [transactions, selectedDate]);

  // Date picker handlers
  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (date) {
        setSelectedDate(date);
      }
    } else {
      if (date) {
        setTempDate(date);
      }
    }
  };

  const confirmDate = () => {
    setSelectedDate(tempDate);
    setShowDatePicker(false);
  };

  const cancelDatePicker = () => {
    setTempDate(selectedDate || new Date());
    setShowDatePicker(false);
  };

  const clearDateFilter = () => {
    setSelectedDate(null);
  };

  // Group transactions by date for SectionList
  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    
    filteredTransactions.forEach(transaction => {
      const dateKey = startOfDay(new Date(transaction.date)).getTime().toString();
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(transaction);
    });

    // Convert to SectionList format and sort by date (newest first)
    return Object.keys(groups)
      .sort((a, b) => parseInt(b) - parseInt(a))
      .map(dateKey => {
        const date = new Date(parseInt(dateKey));
        let title: string;
        
        if (isToday(date)) {
          title = 'Hari Ini';
        } else if (isYesterday(date)) {
          title = 'Kemarin';
        } else {
          title = format(date, 'EEEE, d MMMM yyyy', { locale: idLocale });
        }
        
        return {
          title,
          date: dateKey,
          data: groups[dateKey].sort((a, b) => b.date - a.date),
        };
      });
  }, [filteredTransactions]);

  // Handle edit transaction - navigate to add screen with transaction data
  const handleEditTransaction = (transaction: Transaction) => {
    router.push({
      pathname: '/(tabs)/add',
      params: { transactionId: transaction.id }
    });
  };

  // Handle delete transaction
  const handleDelete = (transaction: Transaction) => {
    Alert.alert(
      'Hapus Transaksi',
      `Yakin ingin menghapus "${transaction.title}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const result = await removeTransaction(transaction.id);
            if (result.success) {
              // Refresh data
              await Promise.all([
                loadTransactions(),
                loadBalanceSummary(),
                loadRecentTransactions(),
              ]);
            } else {
              Alert.alert('Error', result.error || 'Gagal menghapus transaksi');
            }
          },
        },
      ]
    );
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity 
      style={styles.transactionItem}
      onPress={() => handleEditTransaction(item)}
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.transactionIconContainer}>
        <Ionicons name={item.categoryIcon as any} size={24} color={Colors.primary} />
      </View>
      <View style={styles.transactionDetails}>
        <Text style={styles.transactionTitle}>{item.title}</Text>
        <Text style={styles.transactionCategory}>
          {item.category} • {format(new Date(item.date), 'HH:mm', { locale: idLocale })}
        </Text>
        {item.note ? (
          <Text style={styles.transactionNote} numberOfLines={1}>{item.note}</Text>
        ) : null}
      </View>
      <View style={styles.amountContainer}>
        <Text style={[
          styles.transactionAmount, 
          { color: item.type === 'expense' ? Colors.expense : Colors.success }
        ]}>
          {item.type === 'expense' ? '-' : '+'}{formatRupiah(item.amount)}
        </Text>
        {!item.isSynced && (
          <Ionicons name="cloud-offline-outline" size={12} color={Colors.textSecondary} />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSectionHeader = ({ section }: { section: { title: string; data: Transaction[] } }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{section.title}</Text>
      <Text style={styles.sectionHeaderCount}>{section.data.length} transaksi</Text>
    </View>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={64} color={Colors.textSecondary} />
      <Text style={styles.emptyTitle}>Tidak ada transaksi</Text>
      <Text style={styles.emptySubtitle}>
        {selectedDate 
          ? `Tidak ada transaksi pada ${format(selectedDate, 'd MMMM yyyy', { locale: idLocale })}` 
          : filter !== 'all' 
            ? `Belum ada ${filter === 'income' ? 'pemasukan' : 'pengeluaran'}`
            : 'Mulai catat transaksi pertamamu'}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Riwayat Transaksi</Text>
        <Text style={styles.transactionCount}>{filteredTransactions.length} transaksi</Text>
      </View>

      <TouchableOpacity 
        style={styles.datePickerButton}
        onPress={() => {
          setTempDate(selectedDate || new Date());
          setShowDatePicker(true);
        }}
      >
        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
        <Text style={styles.datePickerText}>
          {selectedDate 
            ? format(selectedDate, 'EEEE, d MMMM yyyy', { locale: idLocale })
            : 'Pilih tanggal...'}
        </Text>
        {selectedDate ? (
          <TouchableOpacity onPress={clearDateFilter} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        ) : (
          <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
        )}
      </TouchableOpacity>

      {/* Date Picker Modal (iOS) */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
        >
          <View style={styles.datePickerModal}>
            <View style={styles.datePickerModalContent}>
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={cancelDatePicker}>
                  <Text style={styles.datePickerCancel}>Batal</Text>
                </TouchableOpacity>
                <Text style={styles.datePickerTitle}>Pilih Tanggal</Text>
                <TouchableOpacity onPress={confirmDate}>
                  <Text style={styles.datePickerDone}>Selesai</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                maximumDate={new Date()}
                locale="id-ID"
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Date Picker (Android) */}
      {Platform.OS === 'android' && showDatePicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          maximumDate={new Date()}
        />
      )}

      <View style={styles.filterContainer}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[styles.filterChip, filter === f.value && styles.activeFilterChip]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterText, filter === f.value && styles.activeFilterText]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && transactions.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Memuat transaksi...</Text>
        </View>
      ) : (
        <SectionList
          sections={groupedTransactions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderTransaction}
          renderSectionHeader={renderSectionHeader}
          ListEmptyComponent={renderEmptyList}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  transactionCount: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderRadius: 16,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    gap: 10,
  },
  datePickerText: {
    flex: 1,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  datePickerModal: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  datePickerModalContent: {
    backgroundColor: Colors.surfaceDark,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDark,
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  datePickerCancel: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  datePickerDone: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  activeFilterChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeFilterText: {
    color: Colors.backgroundBlack,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  sectionHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    textTransform: 'capitalize',
  },
  sectionHeaderCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderDark,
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
  transactionNote: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  amountContainer: {
    alignItems: 'flex-end',
    gap: 4,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
});

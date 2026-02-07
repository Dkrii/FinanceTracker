import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTransactionStore } from '@/src/stores/transactionStore';
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES, TransactionInput } from '@/src/types';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function EditScreen() {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const params = useLocalSearchParams<{ transactionId: string }>();

    const { updateTransaction, removeTransaction, loadRecentTransactions, loadBalanceSummary, loadTransactions } = useTransactionStore();

    const [type, setType] = useState<'expense' | 'income'>('expense');
    const [amount, setAmount] = useState('');
    const [title, setTitle] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedCategoryIcon, setSelectedCategoryIcon] = useState<string>('');
    const [note, setNote] = useState('');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [tempDate, setTempDate] = useState(new Date());
    const [isLoading, setIsLoading] = useState(true);

    // Get categories based on type
    const categories = type === 'expense' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;

    // Load transaction data on mount
    useEffect(() => {
        const loadTransaction = async () => {
            if (!params.transactionId) {
                Alert.alert('Error', 'Transaksi tidak ditemukan');
                router.back();
                return;
            }

            setIsLoading(true);
            await loadTransactions();

            const transaction = useTransactionStore.getState().transactions.find(t => t.id === params.transactionId);

            if (transaction) {
                setType(transaction.type);
                setAmount(transaction.amount.toString());
                setTitle(transaction.title);
                setSelectedCategory(transaction.category);
                setSelectedCategoryIcon(transaction.categoryIcon);
                setNote(transaction.note || '');
                setSelectedDate(new Date(transaction.date));
                setTempDate(new Date(transaction.date));
            } else {
                Alert.alert('Error', 'Transaksi tidak ditemukan');
                router.back();
            }

            setIsLoading(false);
        };

        loadTransaction();
    }, [params.transactionId]);

    // Format amount with thousand separators
    const formatAmountInput = (value: string) => {
        const numericValue = value.replace(/[^0-9]/g, '');
        return numericValue;
    };

    const handleAmountChange = (value: string) => {
        const formatted = formatAmountInput(value);
        setAmount(formatted);
    };

    const displayAmount = () => {
        if (!amount) return '';
        return parseInt(amount).toLocaleString('id-ID');
    };

    const handleCategorySelect = (cat: typeof categories[0]) => {
        setSelectedCategory(cat.name);
        setSelectedCategoryIcon(cat.icon);
        setTitle(cat.name);
    };

    const handleSave = async () => {
        if (!amount || parseInt(amount) <= 0) {
            Alert.alert('Error', 'Masukkan jumlah yang valid');
            return;
        }
        if (!selectedCategory) {
            Alert.alert('Error', 'Pilih kategori terlebih dahulu');
            return;
        }
        if (!title.trim()) {
            Alert.alert('Error', 'Masukkan judul transaksi');
            return;
        }

        Alert.alert(
            'Simpan Perubahan',
            'Yakin ingin menyimpan perubahan transaksi ini?',
            [
                { text: 'Batal', style: 'cancel' },
                { text: 'Simpan', onPress: performSave }
            ]
        );
    };

    const performSave = async () => {
        setIsSaving(true);

        const transactionInput: TransactionInput = {
            title: title.trim(),
            amount: parseInt(amount),
            type,
            category: selectedCategory!,
            categoryIcon: selectedCategoryIcon,
            note: note.trim(),
            date: selectedDate.getTime(),
        };

        const result = await updateTransaction(params.transactionId!, transactionInput);

        setIsSaving(false);

        if (result.success) {
            await Promise.all([
                loadRecentTransactions(),
                loadBalanceSummary(),
            ]);

            Alert.alert('Sukses', 'Transaksi berhasil diperbarui', [
                { text: 'OK', onPress: () => router.replace('/(tabs)/transactions') }
            ]);
        } else {
            Alert.alert('Error', result.error || 'Gagal menyimpan transaksi');
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Hapus Transaksi',
            'Yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan.',
            [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: async () => {
                        setIsDeleting(true);
                        const result = await removeTransaction(params.transactionId!);
                        setIsDeleting(false);

                        if (result.success) {
                            await Promise.all([
                                loadRecentTransactions(),
                                loadBalanceSummary(),
                            ]);
                            Alert.alert('Sukses', 'Transaksi berhasil dihapus', [
                                { text: 'OK', onPress: () => router.replace('/(tabs)/transactions') }
                            ]);
                        } else {
                            Alert.alert('Error', result.error || 'Gagal menghapus transaksi');
                        }
                    }
                }
            ]
        );
    };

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
        setTempDate(selectedDate);
        setShowDatePicker(false);
    };

    const openDatePicker = () => {
        setTempDate(selectedDate);
        setShowDatePicker(true);
    };

    if (isLoading) {
        return (
            <View style={[styles.container, styles.loadingContainer, { paddingTop: insets.top }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Memuat transaksi...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
                    showsVerticalScrollIndicator={false}
                >

                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Edit Transaksi</Text>
                        <TouchableOpacity
                            onPress={() => router.replace('/(tabs)/transactions')}
                            style={styles.closeButton}
                        >
                            <Ionicons name="close" size={24} color={Colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Type Switcher */}
                    <View style={styles.typeSwitcher}>
                        <TouchableOpacity
                            style={[styles.typeButton, type === 'expense' && styles.activeTypeButton]}
                            onPress={() => setType('expense')}
                        >
                            <Text style={[styles.typeText, type === 'expense' && styles.activeTypeText]}>Pengeluaran</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.typeButton, type === 'income' && styles.activeTypeButton]}
                            onPress={() => setType('income')}
                        >
                            <Text style={[styles.typeText, type === 'income' && styles.activeTypeText]}>Pemasukan</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Amount Input */}
                    <View style={styles.amountContainer}>
                        <Text style={styles.currencyPrefix}>Rp</Text>
                        <TextInput
                            style={styles.amountInput}
                            value={displayAmount()}
                            onChangeText={handleAmountChange}
                            keyboardType="numeric"
                            placeholder="0"
                            placeholderTextColor={Colors.textSecondary}
                        />
                    </View>

                    {/* Title Input */}
                    <Text style={styles.sectionTitle}>Judul</Text>
                    <TextInput
                        style={styles.titleInput}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="Contoh: Belanja bulanan"
                        placeholderTextColor={Colors.textSecondary}
                    />

                    {/* Categories Grid */}
                    <Text style={styles.sectionTitle}>Kategori</Text>
                    <View style={styles.categoriesGrid}>
                        {categories.map((cat) => (
                            <TouchableOpacity
                                key={cat.id}
                                style={[
                                    styles.categoryItem,
                                    selectedCategory === cat.name && styles.selectedCategoryItem
                                ]}
                                onPress={() => handleCategorySelect(cat)}
                            >
                                <View style={[
                                    styles.categoryIcon,
                                    selectedCategory === cat.name && styles.selectedCategoryIcon
                                ]}>
                                    <Ionicons
                                        name={cat.icon as any}
                                        size={24}
                                        color={selectedCategory === cat.name ? Colors.backgroundDark : Colors.textPrimary}
                                    />
                                </View>
                                <Text style={[
                                    styles.categoryName,
                                    selectedCategory === cat.name && styles.selectedCategoryName
                                ]}>{cat.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Note Input */}
                    <Text style={styles.sectionTitle}>Catatan (Opsional)</Text>
                    <TextInput
                        style={styles.noteInput}
                        value={note}
                        onChangeText={setNote}
                        placeholder="Tulis catatan..."
                        placeholderTextColor={Colors.textSecondary}
                        multiline
                    />

                    {/* Date Picker */}
                    <View style={styles.dateRow}>
                        <Text style={styles.sectionTitle}>Tanggal</Text>
                        <TouchableOpacity style={styles.dateButton} onPress={openDatePicker}>
                            <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                            <Text style={styles.dateText}>
                                {format(selectedDate, 'd MMMM yyyy', { locale: idLocale })}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Date Picker Modal */}
                    <Modal
                        visible={showDatePicker}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={cancelDatePicker}
                    >
                        <View style={styles.datePickerOverlay}>
                            <View style={styles.datePickerContainer}>
                                <View style={styles.datePickerHeader}>
                                    <Text style={styles.datePickerTitle}>Pilih Tanggal</Text>
                                </View>

                                <DateTimePicker
                                    value={tempDate}
                                    mode="date"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    onChange={handleDateChange}
                                    maximumDate={new Date()}
                                    locale="id-ID"
                                    style={styles.datePicker}
                                />

                                <View style={styles.datePickerButtons}>
                                    <TouchableOpacity
                                        style={styles.datePickerCancelButton}
                                        onPress={cancelDatePicker}
                                    >
                                        <Text style={styles.datePickerCancelText}>Batal</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.datePickerConfirmButton}
                                        onPress={confirmDate}
                                    >
                                        <Text style={styles.datePickerConfirmText}>Selesai</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal>

                    {/* Save Button */}
                    <TouchableOpacity
                        style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                        onPress={handleSave}
                        disabled={isSaving || isDeleting}
                    >
                        {isSaving ? (
                            <ActivityIndicator color={Colors.backgroundDark} />
                        ) : (
                            <Text style={styles.saveButtonText}>Simpan Perubahan</Text>
                        )}
                    </TouchableOpacity>

                    {/* Delete Button */}
                    <TouchableOpacity
                        style={[styles.deleteButton, isDeleting && styles.deleteButtonDisabled]}
                        onPress={handleDelete}
                        disabled={isDeleting || isSaving}
                    >
                        {isDeleting ? (
                            <ActivityIndicator color={Colors.error} />
                        ) : (
                            <>
                                <Ionicons name="trash-outline" size={20} color={Colors.error} />
                                <Text style={styles.deleteButtonText}>Hapus Transaksi</Text>
                            </>
                        )}
                    </TouchableOpacity>

                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.backgroundDark,
    },
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        color: Colors.textSecondary,
        fontSize: 16,
    },
    scrollContent: {
        padding: 20,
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
    closeButton: {
        padding: 8,
        backgroundColor: Colors.surfaceDark,
        borderRadius: 20,
    },
    typeSwitcher: {
        flexDirection: 'row',
        backgroundColor: Colors.surfaceDark,
        borderRadius: 16,
        padding: 4,
        marginBottom: 32,
    },
    typeButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 12,
    },
    activeTypeButton: {
        backgroundColor: Colors.surfaceInput,
    },
    typeText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    activeTypeText: {
        color: Colors.primary,
    },
    amountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 32,
        justifyContent: 'center',
    },
    currencyPrefix: {
        fontSize: 24,
        color: Colors.textSecondary,
        marginRight: 8,
        fontWeight: '600',
    },
    amountInput: {
        fontSize: 48,
        fontWeight: '700',
        color: Colors.textPrimary,
        minWidth: 100,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 16,
    },
    titleInput: {
        backgroundColor: Colors.surfaceDark,
        borderRadius: 16,
        padding: 16,
        color: Colors.textPrimary,
        fontSize: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.borderDark,
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 32,
    },
    categoryItem: {
        width: '21%',
        alignItems: 'center',
    },
    categoryIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.surfaceDark,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: Colors.borderDark,
    },
    selectedCategoryItem: {
        //
    },
    selectedCategoryIcon: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    categoryName: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    selectedCategoryName: {
        color: Colors.primary,
        fontWeight: '600',
    },
    noteInput: {
        backgroundColor: Colors.surfaceDark,
        borderRadius: 16,
        padding: 16,
        color: Colors.textPrimary,
        fontSize: 16,
        minHeight: 100,
        textAlignVertical: 'top',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.borderDark,
    },
    dateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 40,
    },
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surfaceDark,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 8,
    },
    dateText: {
        color: Colors.textPrimary,
        fontWeight: '500',
    },
    saveButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 18,
        borderRadius: 24,
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    saveButtonDisabled: {
        opacity: 0.7,
    },
    saveButtonText: {
        color: Colors.backgroundBlack,
        fontSize: 18,
        fontWeight: '700',
    },
    deleteButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 18,
        borderRadius: 24,
        marginTop: 16,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 1,
        borderColor: Colors.error,
    },
    deleteButtonDisabled: {
        opacity: 0.7,
    },
    deleteButtonText: {
        color: Colors.error,
        fontSize: 18,
        fontWeight: '700',
        marginLeft: 8,
    },
    datePickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    datePickerContainer: {
        backgroundColor: Colors.backgroundDark,
        borderRadius: 24,
        width: '100%',
        maxWidth: 340,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.borderDark,
    },
    datePickerHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderDark,
        alignItems: 'center',
    },
    datePickerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    datePicker: {
        backgroundColor: Colors.backgroundDark,
    },
    datePickerButtons: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: Colors.borderDark,
    },
    datePickerCancelButton: {
        flex: 1,
        padding: 16,
        alignItems: 'center',
        borderRightWidth: 1,
        borderRightColor: Colors.borderDark,
    },
    datePickerCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textSecondary,
    },
    datePickerConfirmButton: {
        flex: 1,
        padding: 16,
        alignItems: 'center',
        backgroundColor: Colors.primary,
    },
    datePickerConfirmText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.backgroundDark,
    },
});

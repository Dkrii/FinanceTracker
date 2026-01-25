import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/src/stores/authStore';
import { useTransactionStore } from '@/src/stores/transactionStore';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  
  const { 
    user, 
    logout,
    updateProfile,
  } = useAuthStore();
  
  const { syncData, syncStatus, pendingSyncCount } = useTransactionStore();
  
  // Local state for toggles
  const [notifications, setNotifications] = useState(user?.settings?.notifications ?? true);

  // Handle edit profile
  const handleOpenEditProfile = () => {
    setEditName(user?.fullName || '');
    setShowEditProfile(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Error', 'Nama tidak boleh kosong');
      return;
    }

    setIsSavingProfile(true);
    try {
      const result = await updateProfile({ fullName: editName.trim() });
      if (result.success) {
        Alert.alert('Sukses', 'Profil berhasil diperbarui');
        setShowEditProfile(false);
      } else {
        Alert.alert('Error', result.error || 'Gagal memperbarui profil');
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal memperbarui profil');
    } finally {
      setIsSavingProfile(false);
    }
  };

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

  // Handle logout
  const handleLogout = () => {
    Alert.alert(
      'Keluar',
      'Yakin ingin keluar dari akun?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              await logout();
              router.replace('/(auth)/login');
            } catch (error) {
              Alert.alert('Error', 'Gagal keluar dari akun');
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  // Handle sync
  const handleSync = async () => {
    try {
      await syncData();
      Alert.alert('Sukses', 'Data berhasil disinkronkan');
    } catch (error) {
      Alert.alert('Error', 'Gagal menyinkronkan data');
    }
  };

  interface MenuItem {
    id: string;
    title: string;
    icon: string;
    type: 'toggle' | 'value' | 'action' | 'link';
    value?: boolean | string;
    onToggle?: (value: boolean) => void;
    onPress?: () => void;
    badge?: number;
    disabled?: boolean;
    subtitle?: string;
  }

  const MENU_ITEMS: MenuItem[] = [
    { 
      id: '1', 
      title: 'Notifikasi', 
      icon: 'notifications-outline', 
      type: 'toggle', 
      value: notifications,
      onToggle: setNotifications,
    },
    { 
      id: '2', 
      title: 'Bahasa', 
      icon: 'language-outline', 
      type: 'value', 
      value: user?.settings?.language || 'Indonesia',
      onPress: () => Alert.alert('Segera Hadir', 'Fitur pemilihan bahasa akan segera hadir.'),
    },
    { 
      id: '3', 
      title: 'Sinkronisasi', 
      icon: 'sync-circle-outline', 
      type: 'action',
      onPress: handleSync,
      badge: pendingSyncCount > 0 ? pendingSyncCount : undefined,
    },
    { 
      id: '4', 
      title: 'Tentang Aplikasi', 
      icon: 'information-circle-outline', 
      type: 'link',
      onPress: () => setShowAboutModal(true),
    },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        
        <Text style={styles.headerTitle}>Pengaturan</Text>

        {/* Profile Card */}
        <TouchableOpacity style={styles.profileCard} onPress={handleOpenEditProfile} activeOpacity={0.7}>
          <View style={styles.avatarContainer}>
             <Text style={styles.avatarText}>{getUserInitials()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.fullName || 'User'}</Text>
            <Text style={styles.profileEmail}>{user?.email || '-'}</Text>
          </View>
          <View style={styles.editButton}>
            <Ionicons name="create-outline" size={20} color={Colors.primary} />
          </View>
        </TouchableOpacity>

        {/* Sync Status Banner */}
        {syncStatus === 'syncing' && (
          <View style={styles.syncBanner}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.syncBannerText}>Menyinkronkan data...</Text>
          </View>
        )}
        
        {pendingSyncCount > 0 && syncStatus !== 'syncing' && (
          <TouchableOpacity style={styles.syncBanner} onPress={handleSync}>
            <Ionicons name="cloud-offline-outline" size={20} color={Colors.warning} />
            <Text style={styles.syncBannerText}>
              {pendingSyncCount} transaksi belum disinkronkan
            </Text>
            <Ionicons name="refresh-outline" size={20} color={Colors.primary} />
          </TouchableOpacity>
        )}

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Umum</Text>
          <View style={styles.menuContainer}>
             {MENU_ITEMS.map((item, index) => (
               <TouchableOpacity 
                 key={item.id} 
                 style={[
                   styles.menuItem,
                   index === MENU_ITEMS.length - 1 && styles.lastMenuItem
                 ]}
                 onPress={item.onPress}
                 disabled={item.disabled}
               >
                 <View style={styles.menuIconContainer}>
                    <Ionicons name={item.icon as any} size={20} color={Colors.textPrimary} />
                 </View>
                 <View style={styles.menuTextContainer}>
                   <Text style={[styles.menuTitle, item.disabled && styles.menuTitleDisabled]}>
                     {item.title}
                   </Text>
                   {item.subtitle && (
                     <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                   )}
                 </View>
                 
                 {item.type === 'toggle' && (
                   <Switch 
                     value={item.value as boolean} 
                     onValueChange={item.onToggle}
                     trackColor={{ false: Colors.surfaceInput, true: Colors.primary }}
                     thumbColor={"#fff"}
                     disabled={item.disabled}
                   />
                 )}
                 
                 {item.type === 'value' && (
                    <View style={{flexDirection: 'row', alignItems: 'center'}}>
                        <Text style={styles.menuValue}>{item.value as string}</Text>
                        <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
                    </View>
                 )}

                 {item.type === 'link' && (
                    <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
                 )}

                 {item.type === 'action' && (
                    <View style={styles.actionContainer}>
                      {item.badge && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      )}
                      <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
                    </View>
                 )}
               </TouchableOpacity>
             ))}
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={Colors.error} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
              <Text style={styles.logoutText}>Keluar</Text>
            </>
          )}
        </TouchableOpacity>
        
        <Text style={styles.versionText}>Versi 1.0.0</Text>

      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfile}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditProfile(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profil</Text>
              <TouchableOpacity 
                onPress={() => setShowEditProfile(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Avatar */}
              <View style={styles.modalAvatarContainer}>
                <View style={styles.modalAvatar}>
                  <Text style={styles.modalAvatarText}>{getUserInitials()}</Text>
                </View>
              </View>

              {/* Name Input */}
              <Text style={styles.inputLabel}>Nama Lengkap</Text>
              <TextInput
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Masukkan nama lengkap"
                placeholderTextColor={Colors.textSecondary}
                autoCapitalize="words"
              />

              {/* Email (Read-only) */}
              <Text style={styles.inputLabel}>Email</Text>
              <View style={styles.readOnlyInput}>
                <Text style={styles.readOnlyText}>{user?.email || '-'}</Text>
                <Ionicons name="lock-closed-outline" size={16} color={Colors.textSecondary} />
              </View>
              <Text style={styles.inputHint}>Email tidak dapat diubah</Text>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setShowEditProfile(false)}
              >
                <Text style={styles.cancelButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveButton, isSavingProfile && styles.saveButtonDisabled]}
                onPress={handleSaveProfile}
                disabled={isSavingProfile}
              >
                {isSavingProfile ? (
                  <ActivityIndicator size="small" color={Colors.backgroundDark} />
                ) : (
                  <Text style={styles.saveButtonText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* About App Modal */}
      <Modal
        visible={showAboutModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowAboutModal(false)}
      >
        <View style={styles.aboutModalOverlay}>
          <View style={styles.aboutModalContent}>
            {/* App Icon */}
            <View style={styles.aboutIconContainer}>
              <Ionicons name="wallet" size={48} color={Colors.primary} />
            </View>

            {/* App Name & Version */}
            <Text style={styles.aboutAppName}>Finance Tracker</Text>
            <Text style={styles.aboutVersion}>Versi 1.0</Text>

            {/* Divider */}
            <View style={styles.aboutDivider} />

            {/* Description */}
            <Text style={styles.aboutDescription}>
              Kelola keuangan Anda dengan mudah dan cerdas. Catat pemasukan, pengeluaran, dan pantau statistik keuangan dalam satu aplikasi sederhana.
            </Text>

            {/* Developer Info */}
            <View style={styles.aboutDeveloperContainer}>
              <Text style={styles.aboutDeveloperLabel}>Dikembangkan oleh</Text>
              <Text style={styles.aboutDeveloperName}>Dikri Ali</Text>
            </View>

            {/* Close Button */}
            <TouchableOpacity 
              style={styles.aboutCloseButton}
              onPress={() => setShowAboutModal(false)}
            >
              <Text style={styles.aboutCloseButtonText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 24,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceInput,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  editButton: {
    padding: 8,
  },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  syncBannerText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  menuSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 12,
    marginLeft: 4,
  },
  menuContainer: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceInput,
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  menuIconContainer: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceInput,
    borderRadius: 8,
    marginRight: 12,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  menuTitleDisabled: {
    color: Colors.textSecondary,
  },
  menuSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  menuValue: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginRight: 8,
  },
  actionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.backgroundDark,
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 16,
    marginBottom: 24,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.error,
    marginLeft: 8,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSecondary,
    opacity: 0.5,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.backgroundDark,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderDark,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  modalAvatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceInput,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  modalAvatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.primary,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    marginBottom: 16,
  },
  readOnlyInput: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderDark,
    opacity: 0.7,
  },
  readOnlyText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  inputHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    marginLeft: 4,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.surfaceDark,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.backgroundDark,
  },
  // About Modal Styles
  aboutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  aboutModalContent: {
    backgroundColor: Colors.backgroundDark,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  aboutIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: 'rgba(19, 236, 164, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  aboutAppName: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  aboutVersion: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  aboutDivider: {
    width: '100%',
    height: 1,
    backgroundColor: Colors.borderDark,
    marginVertical: 16,
  },
  aboutDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  aboutDeveloperContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  aboutDeveloperLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  aboutDeveloperName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  aboutCloseButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 16,
  },
  aboutCloseButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.backgroundDark,
  },
});

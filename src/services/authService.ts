// ============================================
// Authentication Service
// ============================================
// Handles Firebase Authentication and local user management

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithCredential,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
  UserCredential,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { auth, db, COLLECTIONS, getFirebaseErrorMessage } from '../config/firebase';
import { 
  User, 
  UserSettings, 
  DEFAULT_USER_SETTINGS,
  LoginCredentials,
  RegisterCredentials,
  ApiResponse,
} from '../types';
import { saveUser, getUser, deleteUserData } from './databaseService';

// Secure storage keys
const SECURE_KEYS = {
  USER_UID: 'user_uid',
  BIOMETRIC_TOKEN: 'biometric_token',
} as const;

// ============================================
// Auth State Observer
// ============================================

export function subscribeToAuthChanges(
  callback: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

// ============================================
// Email/Password Authentication
// ============================================

/**
 * Register a new user with email and password
 */
export async function register(
  credentials: RegisterCredentials
): Promise<ApiResponse<User>> {
  try {
    const { email, password, fullName } = credentials;
    
    // Create Firebase Auth user
    const userCredential: UserCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    
    const firebaseUser = userCredential.user;
    
    // Update display name in Firebase Auth
    await updateProfile(firebaseUser, { displayName: fullName });
    
    // Create user document in Firestore
    const userData: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || email,
      fullName,
      createdAt: Date.now(),
      settings: DEFAULT_USER_SETTINGS,
    };
    
    await setDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid), {
      ...userData,
      createdAt: serverTimestamp(),
    });
    
    // Save to local SQLite
    await saveUser(userData);
    
    // Store UID securely for biometric login
    await SecureStore.setItemAsync(SECURE_KEYS.USER_UID, firebaseUser.uid);
    
    return {
      success: true,
      data: userData,
      message: 'Registrasi berhasil',
    };
  } catch (error: any) {
    console.error('Register error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error.code || 'unknown'),
    };
  }
}

/**
 * Login with email and password
 */
export async function login(
  credentials: LoginCredentials
): Promise<ApiResponse<User>> {
  try {
    const { email, password } = credentials;
    
    // Sign in with Firebase
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    // Get user data from Firestore
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid));
    
    let userData: User;
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || email,
        fullName: data.fullName || firebaseUser.displayName || '',
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
        settings: data.settings || DEFAULT_USER_SETTINGS,
        statistics: data.statistics,
      };
    } else {
      // Create user document if it doesn't exist (edge case)
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || email,
        fullName: firebaseUser.displayName || '',
        createdAt: Date.now(),
        settings: DEFAULT_USER_SETTINGS,
      };
      
      await setDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid), {
        ...userData,
        createdAt: serverTimestamp(),
      });
    }
    
    // Save to local SQLite
    await saveUser(userData);
    
    // Store UID securely for biometric login
    await SecureStore.setItemAsync(SECURE_KEYS.USER_UID, firebaseUser.uid);
    
    return {
      success: true,
      data: userData,
      message: 'Login berhasil',
    };
  } catch (error: any) {
    console.error('Login error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error.code || 'unknown'),
    };
  }
}

/**
 * Logout current user
 */
export async function logout(): Promise<ApiResponse<void>> {
  try {
    await firebaseSignOut(auth);
    
    // Clear secure storage
    await SecureStore.deleteItemAsync(SECURE_KEYS.USER_UID);
    await SecureStore.deleteItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
    
    return {
      success: true,
      message: 'Logout berhasil',
    };
  } catch (error: any) {
    console.error('Logout error:', error);
    return {
      success: false,
      error: 'Gagal logout',
    };
  }
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string): Promise<ApiResponse<void>> {
  try {
    await sendPasswordResetEmail(auth, email);
    return {
      success: true,
      message: 'Email reset password telah dikirim',
    };
  } catch (error: any) {
    console.error('Reset password error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error.code || 'unknown'),
    };
  }
}

// ============================================
// Google Authentication
// ============================================

/**
 * Sign in with Google credential
 * Note: You need to get the ID token from expo-auth-session or similar
 */
export async function signInWithGoogle(
  idToken: string
): Promise<ApiResponse<User>> {
  try {
    const credential = GoogleAuthProvider.credential(idToken);
    const userCredential = await signInWithCredential(auth, credential);
    const firebaseUser = userCredential.user;
    
    // Check if user exists in Firestore
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid));
    
    let userData: User;
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        fullName: data.fullName || firebaseUser.displayName || '',
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
        settings: data.settings || DEFAULT_USER_SETTINGS,
        statistics: data.statistics,
      };
    } else {
      // Create new user
      userData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        fullName: firebaseUser.displayName || '',
        createdAt: Date.now(),
        settings: DEFAULT_USER_SETTINGS,
      };
      
      await setDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid), {
        ...userData,
        createdAt: serverTimestamp(),
      });
    }
    
    // Save to local SQLite
    await saveUser(userData);
    
    // Store UID securely
    await SecureStore.setItemAsync(SECURE_KEYS.USER_UID, firebaseUser.uid);
    
    return {
      success: true,
      data: userData,
      message: 'Login dengan Google berhasil',
    };
  } catch (error: any) {
    console.error('Google sign in error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error.code || 'unknown'),
    };
  }
}

// ============================================
// Biometric Authentication
// ============================================

/**
 * Check if biometric authentication is available
 */
export async function isBiometricAvailable(): Promise<{
  available: boolean;
  biometryType: LocalAuthentication.AuthenticationType | null;
}> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    
    if (!hasHardware || !isEnrolled) {
      return { available: false, biometryType: null };
    }
    
    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const biometryType = supportedTypes.length > 0 ? supportedTypes[0] : null;
    
    return { available: true, biometryType };
  } catch (error) {
    console.error('Biometric check error:', error);
    return { available: false, biometryType: null };
  }
}

/**
 * Enable biometric authentication for current user
 */
export async function enableBiometric(): Promise<ApiResponse<void>> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return { success: false, error: 'User tidak ditemukan' };
    }
    
    // Authenticate with biometric
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verifikasi identitas Anda',
      cancelLabel: 'Batal',
      disableDeviceFallback: false,
    });
    
    if (!result.success) {
      return { success: false, error: 'Verifikasi biometrik gagal' };
    }
    
    // Store biometric token
    const token = `biometric_${currentUser.uid}_${Date.now()}`;
    await SecureStore.setItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN, token);
    
    return {
      success: true,
      message: 'Biometrik berhasil diaktifkan',
    };
  } catch (error: any) {
    console.error('Enable biometric error:', error);
    return {
      success: false,
      error: 'Gagal mengaktifkan biometrik',
    };
  }
}

/**
 * Authenticate with biometric and get cached user
 */
export async function authenticateWithBiometric(): Promise<ApiResponse<User>> {
  try {
    // Check if biometric token exists
    const biometricToken = await SecureStore.getItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
    const userUid = await SecureStore.getItemAsync(SECURE_KEYS.USER_UID);
    
    if (!biometricToken || !userUid) {
      return { success: false, error: 'Biometrik belum diaktifkan' };
    }
    
    // Authenticate with biometric
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Login dengan biometrik',
      cancelLabel: 'Batal',
      disableDeviceFallback: false,
    });
    
    if (!result.success) {
      return { success: false, error: 'Verifikasi biometrik gagal' };
    }
    
    // Get user from local database
    const localUser = await getUser(userUid);
    
    if (!localUser) {
      return { success: false, error: 'Data user tidak ditemukan' };
    }
    
    return {
      success: true,
      data: localUser,
      message: 'Login biometrik berhasil',
    };
  } catch (error: any) {
    console.error('Biometric auth error:', error);
    return {
      success: false,
      error: 'Gagal login dengan biometrik',
    };
  }
}

/**
 * Disable biometric authentication
 */
export async function disableBiometric(): Promise<ApiResponse<void>> {
  try {
    await SecureStore.deleteItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
    return {
      success: true,
      message: 'Biometrik berhasil dinonaktifkan',
    };
  } catch (error) {
    console.error('Disable biometric error:', error);
    return {
      success: false,
      error: 'Gagal menonaktifkan biometrik',
    };
  }
}

/**
 * Check if biometric is enabled for current user
 */
export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const token = await SecureStore.getItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
    return !!token;
  } catch {
    return false;
  }
}

// ============================================
// User Profile Operations
// ============================================

/**
 * Get current authenticated user
 */
export function getCurrentFirebaseUser(): FirebaseUser | null {
  return auth.currentUser;
}

/**
 * Get current user data from Firestore
 */
export async function getCurrentUserData(): Promise<User | null> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return null;
  
  // Try local first
  const localUser = await getUser(firebaseUser.uid);
  if (localUser) return localUser;
  
  // Fallback to Firestore
  try {
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid));
    if (!userDoc.exists()) return null;
    
    const data = userDoc.data();
    const userData: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      fullName: data.fullName || '',
      createdAt: data.createdAt?.toMillis?.() || Date.now(),
      settings: data.settings || DEFAULT_USER_SETTINGS,
      statistics: data.statistics,
    };
    
    // Cache locally
    await saveUser(userData);
    
    return userData;
  } catch (error) {
    console.error('Get user data error:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  updates: { fullName?: string; settings?: Partial<UserSettings> }
): Promise<ApiResponse<User>> {
  try {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      return { success: false, error: 'User tidak ditemukan' };
    }
    
    const userRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
    const updateData: Record<string, any> = {};
    
    if (updates.fullName) {
      updateData.fullName = updates.fullName;
      await updateProfile(firebaseUser, { displayName: updates.fullName });
    }
    
    if (updates.settings) {
      // Get current settings and merge
      const currentDoc = await getDoc(userRef);
      const currentSettings = currentDoc.data()?.settings || DEFAULT_USER_SETTINGS;
      updateData.settings = { ...currentSettings, ...updates.settings };
    }
    
    await setDoc(userRef, updateData, { merge: true });
    
    // Fetch fresh data from Firestore (not from local cache)
    const userDoc = await getDoc(userRef);
    const data = userDoc.data();
    
    const updatedUser: User = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      fullName: data?.fullName || '',
      createdAt: data?.createdAt?.toMillis?.() || Date.now(),
      settings: data?.settings || DEFAULT_USER_SETTINGS,
      statistics: data?.statistics,
    };
    
    // Update local SQLite database with fresh data
    await saveUser(updatedUser);
    
    return {
      success: true,
      data: updatedUser,
      message: 'Profil berhasil diupdate',
    };
  } catch (error: any) {
    console.error('Update profile error:', error);
    return {
      success: false,
      error: 'Gagal mengupdate profil',
    };
  }
}

/**
 * Delete user account and all data
 */
export async function deleteAccount(): Promise<ApiResponse<void>> {
  try {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      return { success: false, error: 'User tidak ditemukan' };
    }
    
    const uid = firebaseUser.uid;
    
    // Delete local data
    await deleteUserData(uid);
    
    // Note: Deleting Firestore data should be done via Cloud Function
    // for security reasons. For now, we just delete the auth account.
    
    // Delete Firebase Auth account
    await firebaseUser.delete();
    
    // Clear secure storage
    await SecureStore.deleteItemAsync(SECURE_KEYS.USER_UID);
    await SecureStore.deleteItemAsync(SECURE_KEYS.BIOMETRIC_TOKEN);
    
    return {
      success: true,
      message: 'Akun berhasil dihapus',
    };
  } catch (error: any) {
    console.error('Delete account error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error.code || 'unknown'),
    };
  }
}

// ============================================
// Firebase Configuration
// ============================================
// IMPORTANT: Replace these values with your actual Firebase project config
// Get these from Firebase Console > Project Settings > Your apps > Web app

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  initializeAuth,
  Auth 
} from 'firebase/auth';
// @ts-ignore - getReactNativePersistence exists in firebase/auth/react-native
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration
// TODO: Replace with your actual Firebase config from Firebase Console
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'YOUR_API_KEY',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'YOUR_PROJECT_ID',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || 'YOUR_MESSAGING_SENDER_ID',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || 'YOUR_APP_ID',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || 'YOUR_MEASUREMENT_ID',
};

// Initialize Firebase App (singleton pattern)
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

function initializeFirebase(): FirebaseApp {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    
    // Initialize Auth with AsyncStorage persistence for React Native
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
    
    // Initialize Firestore
    db = getFirestore(app);
  } else {
    app = getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  }
  
  return app;
}

// Initialize on module load
initializeFirebase();

// Export initialized instances
export { app, auth, db };
export { firebaseConfig };

// ============================================
// Firestore Collection Names
// ============================================
export const COLLECTIONS = {
  USERS: 'users',
  TRANSACTIONS: 'transactions',
  CATEGORIES: 'categories',
} as const;

// ============================================
// Firebase Error Messages (Indonesian)
// ============================================
export const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Email sudah terdaftar',
  'auth/invalid-email': 'Format email tidak valid',
  'auth/operation-not-allowed': 'Operasi tidak diizinkan',
  'auth/weak-password': 'Password terlalu lemah',
  'auth/user-disabled': 'Akun telah dinonaktifkan',
  'auth/user-not-found': 'Email tidak terdaftar',
  'auth/wrong-password': 'Password salah',
  'auth/invalid-credential': 'Email atau password salah',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti',
  'auth/network-request-failed': 'Gagal terhubung ke server',
  'auth/popup-closed-by-user': 'Login dibatalkan',
  'auth/requires-recent-login': 'Silakan login ulang',
  'permission-denied': 'Akses ditolak',
  'unavailable': 'Layanan tidak tersedia',
  'cancelled': 'Operasi dibatalkan',
  'unknown': 'Terjadi kesalahan',
};

/**
 * Get user-friendly error message from Firebase error code
 */
export function getFirebaseErrorMessage(errorCode: string): string {
  return FIREBASE_ERROR_MESSAGES[errorCode] || FIREBASE_ERROR_MESSAGES['unknown'];
}

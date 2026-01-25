// ============================================
// Auth Store (Zustand)
// ============================================
// Global state management for authentication

import { create } from 'zustand';
import { User, AuthState, LoginCredentials, RegisterCredentials } from '../types';
import {
  login as authLogin,
  register as authRegister,
  logout as authLogout,
  getCurrentUserData,
  subscribeToAuthChanges,
  authenticateWithBiometric,
  isBiometricEnabled,
  isBiometricAvailable,
  updateUserProfile,
} from '../services/authService';
import { performInitialSync, initNetworkListener } from '../services/syncService';
import { initDatabase } from '../services/databaseService';

interface AuthStore extends AuthState {
  // State
  isInitialized: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;

  // Actions
  initialize: () => Promise<void>;
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  register: (credentials: RegisterCredentials) => Promise<{ success: boolean; error?: string }>;
  loginWithBiometric: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: { fullName?: string }) => Promise<{ success: boolean; error?: string }>;
  setUser: (user: User | null) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  // Initial state
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  isInitialized: false,
  biometricAvailable: false,
  biometricEnabled: false,

  // Initialize app and check auth state
  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      // Initialize database
      await initDatabase();

      // Initialize network listener
      initNetworkListener();

      // Check biometric availability
      const { available } = await isBiometricAvailable();
      const enabled = await isBiometricEnabled();

      set({
        biometricAvailable: available,
        biometricEnabled: enabled,
      });

      // Subscribe to auth state changes
      subscribeToAuthChanges(async (firebaseUser) => {
        if (firebaseUser) {
          // User is signed in
          const userData = await getCurrentUserData();
          if (userData) {
            set({
              user: userData,
              isAuthenticated: true,
              isLoading: false,
              isInitialized: true,
            });

            // Perform initial sync in background
            performInitialSync().catch(console.error);
          } else {
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
              isInitialized: true,
            });
          }
        } else {
          // User is signed out
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true,
          });
        }
      });
    } catch (error: any) {
      console.error('Initialize error:', error);
      set({
        error: error.message,
        isLoading: false,
        isInitialized: true,
      });
    }
  },

  // Login with email/password
  login: async (credentials: LoginCredentials) => {
    try {
      set({ isLoading: true, error: null });

      const result = await authLogin(credentials);

      if (result.success && result.data) {
        set({
          user: result.data,
          isAuthenticated: true,
          isLoading: false,
        });

        // Perform initial sync
        performInitialSync().catch(console.error);

        return { success: true };
      } else {
        set({
          error: result.error || 'Login gagal',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Register new user
  register: async (credentials: RegisterCredentials) => {
    try {
      set({ isLoading: true, error: null });

      const result = await authRegister(credentials);

      if (result.success && result.data) {
        // Don't auto-login after registration, user should login manually
        // Logout immediately after creating account
        await authLogout();
        
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });

        return { success: true };
      } else {
        set({
          error: result.error || 'Registrasi gagal',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Login with biometric
  loginWithBiometric: async () => {
    try {
      set({ isLoading: true, error: null });

      const result = await authenticateWithBiometric();

      if (result.success && result.data) {
        set({
          user: result.data,
          isAuthenticated: true,
          isLoading: false,
        });

        // Perform sync
        performInitialSync().catch(console.error);

        return { success: true };
      } else {
        set({
          error: result.error || 'Login biometrik gagal',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Logout
  logout: async () => {
    try {
      set({ isLoading: true });

      await authLogout();

      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
    }
  },

  // Update profile
  updateProfile: async (updates) => {
    try {
      set({ isLoading: true, error: null });

      const result = await updateUserProfile(updates);

      if (result.success && result.data) {
        set({
          user: result.data,
          isLoading: false,
        });
        return { success: true };
      } else {
        set({
          error: result.error || 'Update gagal',
          isLoading: false,
        });
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
      });
      return { success: false, error: error.message };
    }
  },

  // Set user directly
  setUser: (user: User | null) => {
    set({
      user,
      isAuthenticated: !!user,
    });
  },

  // Set error
  setError: (error: string | null) => {
    set({ error });
  },

  // Clear error
  clearError: () => {
    set({ error: null });
  },
}));

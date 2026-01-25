/**
 * Konstanta Warna untuk Aplikasi Finance Tracker
 * Tema gelap dengan aksen hijau
 */

export const Colors = {
  // Warna Utama
  primary: '#13eca4',
  primaryDark: '#0fc88a',
  primaryLight: '#4ef5c0',

  // Background
  backgroundLight: '#f6f8f7',
  backgroundDark: '#10221c',
  backgroundBlack: '#000000',

  // Surface (untuk card, input, dll)
  surfaceLight: '#ffffff',
  surfaceDark: '#1a2c26', // Updated from #19332b
  surfaceDarker: '#162e26', // For cards in dark mode
  surfaceInput: '#1c3a2f', // for input fields

  // Secondary Colors
  secondaryPurple: '#8b5cf6',
  secondaryPink: '#ec4899',
  secondaryCyan: '#06b6d4',
  secondaryOrange: '#f97316',
  secondaryBlue: '#3b82f6',

  // Border
  borderLight: '#e5e7eb',
  borderDark: '#326755', // Keep existing border color for now, or use white/5 (#ffffff0d)

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#92c9b7', // Muted green text
  textTertiary: '#5c8574', // Even more muted
  textDark: '#111418',
  textMuted: '#6b7280',

  // Status
  success: '#13eca4',
  error: '#ef4444', // Red for expense
  expense: '#ff4d4d', // Use this for expenses
  warning: '#f59e0b',
  info: '#3b82f6',

  // Overlay & Decorative
  overlay: 'rgba(0, 0, 0, 0.5)',
  primaryGlow: 'rgba(19, 236, 164, 0.15)',
  primarySubtle: 'rgba(19, 236, 164, 0.1)',
  primarySubtler: 'rgba(19, 236, 164, 0.05)',
  
  // Opacity helper
  white05: 'rgba(255, 255, 255, 0.05)',
  white10: 'rgba(255, 255, 255, 0.10)',
  white20: 'rgba(255, 255, 255, 0.20)',
} as const;

export const Gradients = {
  primary: ['#13eca4', '#0fc88a'],
  background: ['#10221c', '#0d1a15'],
  card: ['#1a2c26', '#152820'], // Updated to match slightly darker tone
} as const;

export type ColorKey = keyof typeof Colors;

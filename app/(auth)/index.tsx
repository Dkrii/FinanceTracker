import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Spacing } from '@/constants/Spacing';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Grid Pattern Background */}
      <View style={styles.gridPattern} />
      
      {/* Decorative Glow Effects */}
      <View style={styles.glowTopLeft} />
      <View style={styles.glowCenter} />

      {/* Main Content */}
      <View style={styles.content}>
        {/* Icon with Glow */}
        <View style={styles.iconWrapper}>
          <View style={styles.iconGlow} />
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="wallet"
              size={56}
              color={Colors.primary}
            />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>UANG KEMANA</Text>

        {/* Subtitle */}
        <View style={styles.subtitleContainer}>
          <Text style={styles.subtitleLight}>Track your flow,</Text>
          <Text style={styles.subtitleBold}>grow your wealth</Text>
        </View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[4] }]}>
        {/* Get Started Button */}
        <TouchableOpacity
          style={styles.startButton}
          onPress={() => router.push('/(auth)/login')}
          activeOpacity={0.85}
        >
          <Text style={styles.startButtonText}>Get Started</Text>
          <Ionicons name="chevron-forward" size={24} color={Colors.backgroundDark} />
        </TouchableOpacity>

        {/* Tagline */}
        <Text style={styles.tagline}>Secure. Futuristic. Simply Yours.</Text>

        {/* Home Indicator Style */}
        <View style={styles.homeIndicator} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  gridPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.08,
    // Grid pattern simulated with borders
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  glowTopLeft: {
    position: 'absolute',
    top: -128,
    left: -128,
    width: 384,
    height: 384,
    backgroundColor: Colors.primary,
    borderRadius: 192,
    opacity: 0.1,
  },
  glowCenter: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    marginLeft: -160,
    marginTop: -160,
    width: 320,
    height: 320,
    backgroundColor: Colors.primary,
    borderRadius: 160,
    opacity: 0.05,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing[6],
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: Spacing[10],
  },
  iconGlow: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    backgroundColor: Colors.primary,
    borderRadius: 60,
    opacity: 0.3,
  },
  iconContainer: {
    width: 128,
    height: 128,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 2,
    borderColor: Colors.primary + '80',
    justifyContent: 'center',
    alignItems: 'center',
    // Neon glow effect
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: Spacing[4],
    // Text glow effect
    textShadowColor: Colors.primary,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  subtitleContainer: {
    alignItems: 'center',
  },
  subtitleLight: {
    fontSize: 18,
    color: '#9ca3af',
    fontWeight: '500',
    letterSpacing: 1,
  },
  subtitleBold: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
    letterSpacing: 1,
    marginTop: 4,
  },
  footer: {
    paddingHorizontal: Spacing[6],
    alignItems: 'center',
  },
  startButton: {
    width: '100%',
    height: 64,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    // Glow effect
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 25,
    elevation: 10,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.backgroundDark,
  },
  tagline: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    marginTop: Spacing[6],
    letterSpacing: 0.5,
  },
  homeIndicator: {
    width: 128,
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    marginTop: Spacing[6],
  },
});

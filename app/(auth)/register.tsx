import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button, Input, SocialButton, Divider } from '@/src/components';
import {
  id,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateRequired,
} from '@/src/utils';
import { Colors, BorderRadius, Spacing } from '@/constants';
import { useAuthStore } from '@/src/stores';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const { register, isLoading } = useAuthStore();

  const validateForm = useCallback((): boolean => {
    const newErrors: typeof errors = {};

    const nameValidation = validateRequired(fullName, 'Nama lengkap');
    if (!nameValidation.isValid) {
      newErrors.fullName = nameValidation.message;
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.message;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      newErrors.password = passwordValidation.message;
    }

    const confirmValidation = validateConfirmPassword(password, confirmPassword);
    if (!confirmValidation.isValid) {
      newErrors.confirmPassword = confirmValidation.message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [fullName, email, password, confirmPassword]);

  const handleRegister = useCallback(async () => {
    if (!validateForm()) return;

    const result = await register({ email, password, fullName });
    
    if (result.success) {
      Alert.alert(
        'Berhasil', 
        'Akun berhasil dibuat! Silakan login dengan akun baru Anda.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
    } else {
      Alert.alert('Error', result.error || 'Gagal membuat akun. Silakan coba lagi.');
    }
  }, [validateForm, email, password, fullName, register]);

  const handleSocialSignUp = useCallback((provider: 'google' | 'apple') => {
    Alert.alert('Info', `Daftar dengan ${provider} akan segera hadir!`);
  }, []);

  const handleSignIn = useCallback(() => {
    router.back();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Decorative Background Blurs */}
      <View style={styles.decorativeBlurTopLeft} />
      <View style={styles.decorativeBlurBottomRight} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back Button */}
          <TouchableOpacity
            onPress={handleSignIn}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>

          {/* Header Section */}
          <View style={styles.header}>
            {/* Logo */}
            <View style={styles.logoContainer}>
              <MaterialCommunityIcons
                name="wallet"
                size={40}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.title}>{id.auth.createAccount}</Text>
            <Text style={styles.subtitle}>{id.auth.createAccountSubtitle}</Text>
          </View>

          {/* Form Section */}
          <View style={styles.form}>
            {/* Full Name Input */}
            <Input
              label={id.auth.fullName}
              placeholder={id.auth.fullNamePlaceholder}
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
              autoCapitalize="words"
              autoComplete="name"
              error={errors.fullName}
            />

            {/* Email Input */}
            <Input
              label={id.auth.emailAddress}
              placeholder={id.auth.emailPlaceholder}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
            />

            {/* Password Input */}
            <Input
              label={id.auth.password}
              placeholder={id.auth.passwordPlaceholder}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              error={errors.password}
            />

            {/* Confirm Password Input */}
            <Input
              label={id.auth.confirmPassword}
              placeholder={id.auth.confirmPasswordPlaceholder}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />

            {/* Register Button */}
            <Button
              title={id.auth.signUp}
              onPress={handleRegister}
              loading={isLoading}
              style={styles.registerButton}
            />
          </View>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <Divider>
              <Text style={styles.dividerText}>{id.auth.orContinueWith}</Text>
            </Divider>
          </View>

          {/* Social Login */}
          <View style={styles.socialContainer}>
            <SocialButton
              provider="google"
              onPress={() => handleSocialSignUp('google')}
            />
            <SocialButton
              provider="apple"
              onPress={() => handleSocialSignUp('apple')}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {id.auth.haveAccount}{' '}
            </Text>
            <TouchableOpacity onPress={handleSignIn}>
              <Text style={styles.signInText}>{id.auth.signIn}</Text>
            </TouchableOpacity>
          </View>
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
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[6],
  },
  decorativeBlurTopLeft: {
    position: 'absolute',
    top: -96,
    left: -96,
    width: 256,
    height: 256,
    backgroundColor: Colors.primarySubtler,
    borderRadius: 128,
    opacity: 0.5,
  },
  decorativeBlurBottomRight: {
    position: 'absolute',
    bottom: -96,
    right: -96,
    width: 256,
    height: 256,
    backgroundColor: Colors.primarySubtle,
    borderRadius: 128,
    opacity: 0.5,
  },

  // Back Button
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[4],
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: Spacing[8],
  },
  logoContainer: {
    width: 64,
    height: 64,
    backgroundColor: Colors.primarySubtle,
    borderRadius: BorderRadius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[6],
    borderWidth: 1,
    borderColor: Colors.primarySubtler,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  // Form
  form: {
    gap: Spacing[5],
  },
  registerButton: {
    marginTop: Spacing[4],
  },

  // Divider
  dividerContainer: {
    marginVertical: Spacing[8],
  },
  dividerText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },

  // Social
  socialContainer: {
    flexDirection: 'row',
    gap: Spacing[4],
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing[8],
    paddingVertical: Spacing[6],
  },
  footerText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  signInText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
});

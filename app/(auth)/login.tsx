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
  Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button, Input, SocialButton, Divider } from '@/src/components';
import { id, validateEmail, validatePassword } from '@/src/utils';
import { Colors, BorderRadius, Spacing } from '@/constants';
import { useAuthStore } from '@/src/stores';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { login, isLoading } = useAuthStore();

  const validateForm = useCallback((): boolean => {
    const newErrors: { email?: string; password?: string } = {};

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      newErrors.email = emailValidation.message;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      newErrors.password = passwordValidation.message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password]);

  const handleLogin = useCallback(async () => {
    if (!validateForm()) return;

    const result = await login({ email, password });
    
    if (!result.success) {
      Alert.alert('Error', result.error || 'Gagal masuk. Silakan coba lagi.');
    }
    // Navigation is handled by auth state change in _layout.tsx
  }, [validateForm, email, password, login]);

  const handleSocialLogin = useCallback((provider: 'google' | 'apple') => {
    Alert.alert('Info', `Login dengan ${provider} akan segera hadir!`);
  }, []);

  const handleForgotPassword = useCallback(() => {
    Alert.alert('Info', 'Fitur lupa kata sandi akan segera hadir!');
  }, []);

  const handleSignUp = useCallback(() => {
    router.push('/(auth)/register');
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

            <Text style={styles.title}>{id.auth.welcomeBack}</Text>
            <Text style={styles.subtitle}>{id.auth.welcomeSubtitle}</Text>
          </View>

          {/* Form Section */}
          <View style={styles.form}>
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
            <View style={styles.passwordContainer}>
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
                autoComplete="password"
                error={errors.password}
              />
              
              {/* Forgot Password Link */}
              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotPasswordButton}
              >
                <Text style={styles.forgotPasswordText}>
                  {id.auth.forgotPassword}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Login Button */}
            <Button
              title={id.auth.login}
              onPress={handleLogin}
              loading={isLoading}
              style={styles.loginButton}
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
              onPress={() => handleSocialLogin('google')}
            />
            <SocialButton
              provider="apple"
              onPress={() => handleSocialLogin('apple')}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {id.auth.noAccount}{' '}
            </Text>
            <TouchableOpacity onPress={handleSignUp}>
              <Text style={styles.signUpText}>{id.auth.signUp}</Text>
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
    justifyContent: 'center',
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
  passwordContainer: {
    gap: Spacing[2],
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: Spacing[1],
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.primary,
  },
  loginButton: {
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
  signUpText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
});

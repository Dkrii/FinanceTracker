/**
 * Utilitas validasi untuk form
 */

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

/**
 * Validasi email
 */
export const validateEmail = (email: string): ValidationResult => {
  if (!email.trim()) {
    return { isValid: false, message: 'Email wajib diisi' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Format email tidak valid' };
  }

  return { isValid: true };
};

/**
 * Validasi password
 */
export const validatePassword = (
  password: string,
  options: { minLength?: number } = {}
): ValidationResult => {
  const { minLength = 8 } = options;

  if (!password) {
    return { isValid: false, message: 'Kata sandi wajib diisi' };
  }

  if (password.length < minLength) {
    return {
      isValid: false,
      message: `Kata sandi minimal ${minLength} karakter`,
    };
  }

  return { isValid: true };
};

/**
 * Validasi konfirmasi password
 */
export const validateConfirmPassword = (
  password: string,
  confirmPassword: string
): ValidationResult => {
  if (!confirmPassword) {
    return { isValid: false, message: 'Konfirmasi kata sandi wajib diisi' };
  }

  if (password !== confirmPassword) {
    return { isValid: false, message: 'Kata sandi tidak cocok' };
  }

  return { isValid: true };
};

/**
 * Validasi field required
 */
export const validateRequired = (
  value: string,
  fieldName: string
): ValidationResult => {
  if (!value.trim()) {
    return { isValid: false, message: `${fieldName} wajib diisi` };
  }

  return { isValid: true };
};

/**
 * Validasi jumlah uang
 */
export const validateAmount = (amount: string | number): ValidationResult => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return { isValid: false, message: 'Jumlah tidak valid' };
  }

  if (numAmount <= 0) {
    return { isValid: false, message: 'Jumlah harus lebih dari 0' };
  }

  return { isValid: true };
};

/**
 * Utilitas format mata uang Rupiah (IDR)
 */

/**
 * Format angka menjadi format Rupiah
 * @param amount - Jumlah yang akan diformat
 * @param options - Opsi tambahan untuk formatting
 * @returns String dalam format Rupiah
 * 
 * @example
 * formatRupiah(1500000) // "Rp1.500.000"
 * formatRupiah(1500000, { withSymbol: false }) // "1.500.000"
 * formatRupiah(1500000.50, { showDecimal: true }) // "Rp1.500.000,50"
 */
export const formatRupiah = (
  amount: number,
  options: {
    withSymbol?: boolean;
    showDecimal?: boolean;
    compact?: boolean;
  } = {}
): string => {
  const { withSymbol = true, showDecimal = false, compact = false } = options;

  if (compact && Math.abs(amount) >= 1000000000) {
    const value = amount / 1000000000;
    const formatted = value.toFixed(1).replace('.', ',').replace(',0', '');
    return withSymbol ? `Rp${formatted} M` : `${formatted} M`;
  }

  if (compact && Math.abs(amount) >= 1000000) {
    const value = amount / 1000000;
    const formatted = value.toFixed(1).replace('.', ',').replace(',0', '');
    return withSymbol ? `Rp${formatted} Jt` : `${formatted} Jt`;
  }

  if (compact && Math.abs(amount) >= 1000) {
    const value = amount / 1000;
    const formatted = value.toFixed(1).replace('.', ',').replace(',0', '');
    return withSymbol ? `Rp${formatted} Rb` : `${formatted} Rb`;
  }

  const formatter = new Intl.NumberFormat('id-ID', {
    style: withSymbol ? 'currency' : 'decimal',
    currency: 'IDR',
    minimumFractionDigits: showDecimal ? 2 : 0,
    maximumFractionDigits: showDecimal ? 2 : 0,
  });

  return formatter.format(amount);
};

/**
 * Parse string Rupiah menjadi number
 * @param value - String dalam format Rupiah
 * @returns Number atau NaN jika tidak valid
 * 
 * @example
 * parseRupiah("Rp1.500.000") // 1500000
 * parseRupiah("1.500.000") // 1500000
 */
export const parseRupiah = (value: string): number => {
  // Hapus simbol Rp, titik pemisah ribuan, dan spasi
  const cleaned = value
    .replace(/Rp\s?/gi, '')
    .replace(/\./g, '')
    .replace(/,/g, '.')
    .trim();

  return parseFloat(cleaned);
};

/**
 * Cek apakah string adalah format Rupiah yang valid
 * @param value - String yang akan dicek
 * @returns Boolean
 */
export const isValidRupiahFormat = (value: string): boolean => {
  const pattern = /^(Rp\s?)?[\d.,]+$/;
  return pattern.test(value.trim());
};

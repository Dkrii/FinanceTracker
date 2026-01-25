/**
 * Konfigurasi Bahasa Indonesia untuk Aplikasi Finance Tracker
 */

export const id = {
  // Umum
  common: {
    loading: 'Memuat...',
    error: 'Terjadi kesalahan',
    retry: 'Coba Lagi',
    cancel: 'Batal',
    save: 'Simpan',
    delete: 'Hapus',
    edit: 'Ubah',
    add: 'Tambah',
    search: 'Cari',
    filter: 'Filter',
    sort: 'Urutkan',
    all: 'Semua',
    none: 'Tidak Ada',
    yes: 'Ya',
    no: 'Tidak',
    ok: 'OK',
    done: 'Selesai',
    next: 'Selanjutnya',
    back: 'Kembali',
    close: 'Tutup',
  },

  // Autentikasi
  auth: {
    welcomeBack: 'Selamat datang',
    welcomeSubtitle: 'Kelola keuangan Anda dengan mudah.',
    emailAddress: 'Alamat Email',
    emailPlaceholder: 'Masukkan email Anda',
    password: 'Kata Sandi',
    passwordPlaceholder: 'Masukkan kata sandi Anda',
    confirmPassword: 'Konfirmasi Kata Sandi',
    confirmPasswordPlaceholder: 'Masukkan ulang kata sandi',
    forgotPassword: 'Lupa Kata Sandi?',
    login: 'Masuk',
    loginWithFaceId: 'Masuk dengan Face ID',
    loginWithTouchId: 'Masuk dengan Touch ID',
    loginWithBiometric: 'Masuk dengan Biometrik',
    orContinueWith: 'Atau lanjutkan dengan',
    noAccount: 'Belum punya akun?',
    signUp: 'Daftar',
    haveAccount: 'Sudah punya akun?',
    signIn: 'Masuk',
    createAccount: 'Buat Akun',
    createAccountSubtitle: 'Mulai perjalanan finansial Anda.',
    fullName: 'Nama Lengkap',
    fullNamePlaceholder: 'Masukkan nama lengkap Anda',
    logout: 'Keluar',
    logoutConfirm: 'Apakah Anda yakin ingin keluar?',
  },

  // Validasi
  validation: {
    required: 'Kolom ini wajib diisi',
    invalidEmail: 'Format email tidak valid',
    passwordTooShort: 'Kata sandi minimal 8 karakter',
    passwordMismatch: 'Kata sandi tidak cocok',
    invalidAmount: 'Jumlah tidak valid',
  },

  // Dashboard
  dashboard: {
    title: 'Dasbor',
    totalBalance: 'Total Saldo',
    income: 'Pemasukan',
    expense: 'Pengeluaran',
    recentTransactions: 'Transaksi Terbaru',
    viewAll: 'Lihat Semua',
    noTransactions: 'Belum ada transaksi',
    thisMonth: 'Bulan Ini',
    lastMonth: 'Bulan Lalu',
    thisYear: 'Tahun Ini',
  },

  // Transaksi
  transaction: {
    title: 'Transaksi',
    addTransaction: 'Tambah Transaksi',
    editTransaction: 'Ubah Transaksi',
    deleteTransaction: 'Hapus Transaksi',
    deleteConfirm: 'Apakah Anda yakin ingin menghapus transaksi ini?',
    type: 'Jenis',
    income: 'Pemasukan',
    expense: 'Pengeluaran',
    transfer: 'Transfer',
    amount: 'Jumlah',
    amountPlaceholder: 'Masukkan jumlah',
    category: 'Kategori',
    selectCategory: 'Pilih Kategori',
    date: 'Tanggal',
    selectDate: 'Pilih Tanggal',
    note: 'Catatan',
    notePlaceholder: 'Tambahkan catatan (opsional)',
    account: 'Akun',
    selectAccount: 'Pilih Akun',
    fromAccount: 'Dari Akun',
    toAccount: 'Ke Akun',
  },

  // Kategori
  category: {
    title: 'Kategori',
    food: 'Makanan & Minuman',
    transportation: 'Transportasi',
    shopping: 'Belanja',
    entertainment: 'Hiburan',
    bills: 'Tagihan',
    health: 'Kesehatan',
    education: 'Pendidikan',
    salary: 'Gaji',
    investment: 'Investasi',
    gift: 'Hadiah',
    other: 'Lainnya',
  },

  // Akun
  account: {
    title: 'Akun',
    addAccount: 'Tambah Akun',
    editAccount: 'Ubah Akun',
    deleteAccount: 'Hapus Akun',
    deleteConfirm: 'Apakah Anda yakin ingin menghapus akun ini?',
    name: 'Nama Akun',
    namePlaceholder: 'Masukkan nama akun',
    type: 'Jenis Akun',
    cash: 'Tunai',
    bank: 'Bank',
    ewallet: 'E-Wallet',
    creditCard: 'Kartu Kredit',
    balance: 'Saldo',
    initialBalance: 'Saldo Awal',
  },

  // Pengaturan
  settings: {
    title: 'Pengaturan',
    profile: 'Profil',
    editProfile: 'Ubah Profil',
    notifications: 'Notifikasi',
    currency: 'Mata Uang',
    language: 'Bahasa',
    theme: 'Tema',
    darkMode: 'Mode Gelap',
    lightMode: 'Mode Terang',
    systemDefault: 'Ikuti Sistem',
    security: 'Keamanan',
    biometric: 'Biometrik',
    changePassword: 'Ubah Kata Sandi',
    about: 'Tentang',
    version: 'Versi',
    privacyPolicy: 'Kebijakan Privasi',
    termsOfService: 'Syarat & Ketentuan',
    help: 'Bantuan',
    feedback: 'Kirim Masukan',
    rateApp: 'Beri Rating',
  },

  // Waktu
  time: {
    today: 'Hari Ini',
    yesterday: 'Kemarin',
    tomorrow: 'Besok',
    thisWeek: 'Minggu Ini',
    lastWeek: 'Minggu Lalu',
    thisMonth: 'Bulan Ini',
    lastMonth: 'Bulan Lalu',
    thisYear: 'Tahun Ini',
    lastYear: 'Tahun Lalu',
    days: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
    daysShort: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
    months: [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ],
    monthsShort: [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ],
  },
} as const;

export type TranslationKey = keyof typeof id;
export type Translations = typeof id;

/**
 * Ambil terjemahan berdasarkan key path
 * @example
 * t('auth.welcomeBack') // "Selamat Datang Kembali"
 */
export const t = (keyPath: string): string => {
  const keys = keyPath.split('.');
  let result: unknown = id;

  for (const key of keys) {
    if (result && typeof result === 'object' && key in result) {
      result = (result as Record<string, unknown>)[key];
    } else {
      return keyPath; // Return key if translation not found
    }
  }

  return typeof result === 'string' ? result : keyPath;
};

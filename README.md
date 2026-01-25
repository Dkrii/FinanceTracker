# Finance Tracker

Aplikasi pelacak keuangan dengan React Native Expo dalam struktur monorepo.

## 🚀 Fitur

- 🔐 Autentikasi (Login/Register)
- 💰 Format mata uang Rupiah (IDR)
- 🌙 Tema gelap dengan aksen hijau
- 📱 Dukungan Face ID / Biometrik
- 🌐 Lokalisasi Bahasa Indonesia

## 📁 Struktur Proyek

```
finance-tracker/
├── apps/
│   └── mobile/                 # Aplikasi React Native Expo
│       ├── app/                # Expo Router (file-based routing)
│       │   ├── (auth)/         # Layar autentikasi
│       │   ├── (tabs)/         # Tab navigasi utama
│       │   └── _layout.tsx     # Root layout
│       ├── constants/          # Konstanta (warna, typography, spacing)
│       └── assets/             # Gambar dan font
├── packages/
│   ├── ui/                     # Komponen UI yang dapat digunakan ulang
│   │   └── src/
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       ├── SocialButton.tsx
│   │       └── Divider.tsx
│   └── utils/                  # Utilitas bersama
│       └── src/
│           ├── currency.ts     # Format Rupiah
│           ├── i18n.ts         # Lokalisasi Indonesia
│           └── validation.ts   # Validasi form
├── package.json                # Root package.json
├── pnpm-workspace.yaml         # Konfigurasi workspace pnpm
└── tsconfig.base.json          # TypeScript base config
```

## 🛠️ Instalasi

### Prasyarat

- Node.js >= 18.0.0
- pnpm >= 8.0.0

### Langkah Instalasi

1. **Install pnpm** (jika belum):
   ```bash
   npm install -g pnpm
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Jalankan aplikasi**:
   ```bash
   pnpm dev
   ```

   Atau langsung dari folder mobile:
   ```bash
   cd apps/mobile
   pnpm start
   ```

## 📱 Menjalankan di Device

### iOS Simulator
```bash
cd apps/mobile
pnpm ios
```

### Android Emulator
```bash
cd apps/mobile
pnpm android
```

### Expo Go
Scan QR code yang muncul di terminal dengan aplikasi Expo Go.

## 🎨 Tema Warna

| Warna | Hex | Penggunaan |
|-------|-----|------------|
| Primary | `#13eca4` | Aksen utama, tombol, link |
| Background Dark | `#10221c` | Latar belakang |
| Surface Dark | `#19332b` | Card, input |
| Border Dark | `#326755` | Border, divider |
| Text Primary | `#ffffff` | Teks utama |
| Text Secondary | `#92c9b7` | Teks sekunder |

## 💵 Format Rupiah

```typescript
import { formatRupiah } from '@finance-tracker/utils';

formatRupiah(1500000);              // "Rp1.500.000"
formatRupiah(1500000, { compact: true }); // "Rp1,5 Jt"
```

## 🌐 Lokalisasi

Semua teks UI tersedia dalam Bahasa Indonesia:

```typescript
import { id, t } from '@finance-tracker/utils';

// Akses langsung
console.log(id.auth.welcomeBack); // "Selamat Datang Kembali"

// Dengan fungsi t()
console.log(t('auth.login')); // "Masuk"
```

## 📄 Lisensi

MIT License

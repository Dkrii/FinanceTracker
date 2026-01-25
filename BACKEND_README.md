# Finance Tracker - Backend Implementation

## 📁 Project Structure

```
src/
├── config/
│   └── firebase.ts          # Firebase initialization & configuration
├── types/
│   └── index.ts             # TypeScript interfaces & Zod schemas
├── services/
│   ├── databaseService.ts   # SQLite local database operations
│   ├── authService.ts       # Authentication (Firebase + Biometric)
│   ├── transactionService.ts # Transaction CRUD operations
│   ├── syncService.ts       # Offline/Online data synchronization
│   ├── statisticsService.ts # Analytics & statistics calculations
│   └── index.ts             # Service exports
├── stores/
│   ├── authStore.ts         # Zustand auth state management
│   ├── transactionStore.ts  # Zustand transaction state management
│   └── index.ts             # Store exports
firebase/
├── firestore.rules.ts       # Security rules reference
└── functions.reference.ts   # Cloud Functions reference
```

## 🚀 Setup Instructions

### 1. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable **Authentication** with Email/Password and Google providers
3. Create a **Firestore Database** in production mode
4. Copy your Firebase config to `.env`:

```bash
# Copy .env.example to .env
cp .env.example .env

# Edit .env with your Firebase credentials
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 2. Deploy Firestore Security Rules

Copy rules from `firebase/firestore.rules.ts` to Firebase Console > Firestore > Rules

### 3. (Optional) Deploy Cloud Functions

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize functions
firebase init functions

# Copy code from firebase/functions.reference.ts
# Deploy
firebase deploy --only functions
```

## 🏗 Architecture

### Offline-First Data Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
│   UI Layer  │◄───►│   SQLite    │◄───►│  Sync Service   │
│ (React Native)│    │ (Local DB)  │     │                 │
└─────────────┘     └─────────────┘     └────────┬────────┘
                                                  │
                    ┌─────────────────────────────┴──────────────────┐
                    │                    Firebase                     │
                    │  ┌──────────┐  ┌──────────┐  ┌───────────────┐ │
                    │  │   Auth   │  │ Firestore │  │Cloud Functions│ │
                    │  └──────────┘  └──────────┘  └───────────────┘ │
                    └────────────────────────────────────────────────┘
```

### Key Features

- **Offline-First**: All data stored locally in SQLite, synced when online
- **Real-time Sync**: Background synchronization with conflict resolution
- **Secure Auth**: Firebase Auth + Biometric (Face ID/Touch ID)
- **Type-Safe**: Full TypeScript with Zod validation

## 📚 Usage Examples

### Authentication

```typescript
import { useAuthStore } from '@/stores';

function LoginScreen() {
  const { login, isLoading, error } = useAuthStore();

  const handleLogin = async () => {
    const result = await login({ email, password });
    if (!result.success) {
      Alert.alert('Error', result.error);
    }
  };
}
```

### Transactions

```typescript
import { useTransactionStore } from '@/stores';

function AddTransactionScreen() {
  const { addTransaction, isLoading } = useTransactionStore();

  const handleAdd = async () => {
    const result = await addTransaction({
      title: 'Makan Siang',
      amount: 50000,
      type: 'expense',
      category: 'Makanan',
      categoryIcon: 'fast-food',
    });
  };
}
```

### Statistics

```typescript
import { useTransactionStore } from '@/stores';

function DashboardScreen() {
  const { 
    totalBalance, 
    monthlyIncome, 
    monthlyExpense,
    loadBalanceSummary 
  } = useTransactionStore();

  useEffect(() => {
    loadBalanceSummary();
  }, []);
}
```

## 🔄 Sync Strategy

### Conflict Resolution: Last-Write-Wins

1. Compare `updatedAt` timestamps
2. If server has newer data → Server wins
3. If local has newer data → Push to server
4. On conflict with same timestamp → Server wins (consistency)

### Sync Queue

- All changes queue in SQLite `sync_queue` table
- Background sync on: app foreground, network restored, every 15 min
- Retry with exponential backoff (max 3 attempts)

## 🔐 Security

- Firebase Security Rules enforce per-user data isolation
- Secure token storage with `expo-secure-store`
- Biometric authentication support
- Input validation with Zod schemas

## 📊 Database Schema

### SQLite Tables

| Table | Purpose |
|-------|---------|
| `users` | Cached user data |
| `transactions` | All financial transactions |
| `categories` | System & custom categories |
| `sync_queue` | Pending sync operations |
| `db_version` | Schema version tracking |

### Firestore Collections

| Collection | Purpose |
|------------|---------|
| `users/{uid}` | User profile & settings |
| `transactions/{id}` | Transaction documents |
| `categories/{id}` | Custom categories |

## 🐛 Troubleshooting

### Common Issues

1. **Firebase Auth Error**: Check `.env` configuration
2. **Sync Failures**: Check network and Firebase rules
3. **SQLite Errors**: Clear app data and reinstall

### Debug Mode

```typescript
// Enable verbose logging
import { initDatabase } from '@/services';

// Check database initialization
await initDatabase();
console.log('Database ready');
```

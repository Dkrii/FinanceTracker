import { Redirect } from 'expo-router';
import { useAuthStore } from '@/src/stores';

export default function Index() {
  const { isAuthenticated } = useAuthStore();
  
  // Redirect berdasarkan status autentikasi
  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }
  
  return <Redirect href="/(auth)" />;
}

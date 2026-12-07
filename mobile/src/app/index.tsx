import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function Index() {
  const { user, ready } = useAuth();
  if (!ready) return <View style={{ flex: 1 }}><Loading /></View>;
  if (!user || user.role === 'ADMIN') return <Redirect href="/login" />;
  return <Redirect href={user.role === 'PROVIDER' ? '/today' : '/home'} />;
}

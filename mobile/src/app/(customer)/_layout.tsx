import { Redirect, Tabs } from 'expo-router';
import { Calendar, Home, Search, User } from 'lucide-react-native';
import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { tabOptions } from '@/lib/tabs';

export default function CustomerTabs() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: ({ color: c }) => <Home size={24} color={c} /> }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: ({ color: c }) => <Search size={24} color={c} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: ({ color: c }) => <Calendar size={24} color={c} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color: c }) => <User size={24} color={c} /> }} />
    </Tabs>
  );
}

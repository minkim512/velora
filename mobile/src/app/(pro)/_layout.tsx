import { Redirect, Tabs } from 'expo-router';
import { Calendar, LayoutGrid, Settings2, Wallet } from 'lucide-react-native';
import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { tabOptions } from '@/lib/tabs';

export default function ProTabs() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if ((!user || user.role !== 'PROVIDER')) return <Redirect href="/" />;
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: ({ color: c }) => <LayoutGrid size={24} color={c} /> }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarIcon: ({ color: c }) => <Calendar size={24} color={c} /> }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: ({ color: c }) => <Wallet size={24} color={c} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color: c }) => <Settings2 size={24} color={c} /> }} />
    </Tabs>
  );
}

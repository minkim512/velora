import { router } from 'expo-router';
import { ChevronRight, CreditCard, Heart, LogOut, ShieldCheck } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Avatar, Screen, T, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { color, space } from '@/lib/theme';

export default function Profile() {
  const { user, logout } = useAuth();
  const rows = [
    { icon: CreditCard, label: 'Payment methods', sub: 'Visa •••• 4242 (test mode)' },
    { icon: Heart, label: 'Saved venues', sub: 'Your favorites in one place' },
    { icon: ShieldCheck, label: 'Cancellation policy', sub: 'Free until 24h before · then 50%' },
  ];
  return (
    <Screen>
      <T v="h1" style={{ marginTop: space.sm }}>Profile</T>
      <View style={[styles.row, { gap: 14 }]}>
        <Avatar uri={user?.avatarUrl} size={64} />
        <View><T v="h3">{user?.name}</T><T c={color.textSecondary}>{user?.email}</T></View>
      </View>
      <View>
        {rows.map(({ icon: I, label, sub }) => (
          <View key={label} style={[styles.row, { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.subtle, gap: 12 }]}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' }}><I size={20} color={color.brand} /></View>
            <View style={{ flex: 1 }}><T v="bodyStrong">{label}</T><T v="caption" c={color.textSecondary}>{sub}</T></View>
            <ChevronRight size={18} color={color.iconMuted} />
          </View>
        ))}
      </View>
      <Pressable onPress={async () => { await logout(); router.replace('/login'); }} style={[styles.row, { paddingVertical: 8 }]}>
        <LogOut size={20} color={color.danger} /><T v="bodyStrong" c={color.danger}>Sign out</T>
      </Pressable>
    </Screen>
  );
}

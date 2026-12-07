import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Check, ChevronRight, Navigation, Settings2 } from 'lucide-react-native';
import { Linking, Pressable, View } from 'react-native';
import { BookingCard } from '@/components/cards';
import { Button, Loading, Screen, T, styles } from '@/components/ui';
import { Booking } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useDraft } from '@/lib/draft';
import { dayTime } from '@/lib/format';
import { color, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

export default function Confirmed() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: b } = useFetch<Booking>(`/api/bookings/${id}`);
  const { user } = useAuth();
  const { reset } = useDraft();
  if (!b) return <Screen><Loading /></Screen>;
  const pending = b.status === 'PENDING';
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${b.service.name} at ${b.venue.name}`)}&dates=${iso(b.start)}/${iso(b.end)}&location=${encodeURIComponent(b.venue.extra ?? '')}`;
  const actions = [
    { icon: Calendar, label: 'Add to calendar', sub: 'Google, Apple or Outlook', go: () => Linking.openURL(gcal) },
    { icon: Navigation, label: 'Get directions', sub: b.venue.extra ?? '', go: () => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(`${b.venue.name} ${b.venue.extra} New York`)}`) },
    { icon: Settings2, label: 'Reschedule or cancel', sub: `Free until ${dayTime(b.freeCancellationUntil)}`, go: () => router.replace('/bookings') },
  ];
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 14, paddingTop: space.x3 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: pending ? color.warningBg : color.brandSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: pending ? color.warning : color.brand, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={30} color={color.onBrand} />
          </View>
        </View>
        <T v="h1" center>{pending ? 'Request sent!' : 'You’re booked!'}</T>
        <T c={color.textSecondary} center>
          {pending ? `${b.professional.name} usually replies within 2 hours. We’ve placed a hold on your card — you’re only charged after the visit.`
            : `Confirmation ${b.code} was sent to ${user?.email}. We’ll remind you 24h before.`}
        </T>
      </View>
      <BookingCard b={b} />
      <View>
        {actions.map(({ icon: I, label, sub, go }) => (
          <Pressable key={label} onPress={go} style={[styles.row, { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.border, gap: 12 }]}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' }}><I size={20} color={color.brand} /></View>
            <View style={{ flex: 1 }}><T v="bodyStrong">{label}</T><T v="caption" c={color.textSecondary}>{sub}</T></View>
            <ChevronRight size={18} color={color.iconMuted} />
          </Pressable>
        ))}
      </View>
      <Button size="l" kind="secondary" full label="Back to home" onPress={() => { reset(); router.replace('/home'); }} />
    </Screen>
  );
}

const iso = (s: string) => new Date(s).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

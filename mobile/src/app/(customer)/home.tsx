import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Bell, ChevronDown, ChevronRight, MapPin, Search } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { VenueCardV } from '@/components/cards';
import { ErrorNote, IconBtn, Loading, Screen, Section, T, styles } from '@/components/ui';
import { Booking, VenueSummary } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { day, time } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const CATS: [string, string][] = [
  ['Hair', '1562322140-8baeececf3df'],
  ['Nails', '1519014816548-bf5fe059798b'],
  ['Facials', '1570172619644-dfd03ed5d881'],
  ['Brows & lashes', '1487412947147-5cebf100ffc2'],
  ['Barber', '1595476108010-b4d1f102b1b1'],
];
const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=200&h=200&q=70&auto=format&fit=crop`;

export default function Home() {
  const { user } = useAuth();
  const venues = useFetch<VenueSummary[]>('/api/venues');
  const bookings = useFetch<Booking[]>('/api/bookings');
  const next = bookings.data
    ?.filter((b) => (b.status === 'CONFIRMED' || b.status === 'PENDING') && new Date(b.start) > new Date())
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const deals = venues.data?.filter((v) => v.offPeakDeals).slice(-4) ?? [];

  return (
    <Screen refreshing={venues.loading} onRefresh={() => { venues.reload(); bookings.reload(); }}>
      <View style={[styles.between, { paddingTop: space.sm }]}>
        <View style={{ gap: 2 }}>
          <T v="caption" c={color.textTertiary}>Hi {user?.name.split(' ')[0]} · your location</T>
          <View style={styles.row4}><MapPin size={16} color={color.brand} /><T v="title">SoHo, New York</T><ChevronDown size={16} color={color.icon} /></View>
        </View>
        <IconBtn label="Notifications"><Bell size={20} color={color.icon} /></IconBtn>
      </View>

      <T v="h1">Book beauty & wellness{'\n'}near you</T>

      <Pressable onPress={() => router.push('/explore')} style={[styles.row, { height: 48, borderRadius: radius.lg, backgroundColor: color.subtle, paddingHorizontal: 16 }]}>
        <Search size={20} color={color.iconMuted} />
        <T v="bodyL" c={color.textTertiary}>Treatment or venue</T>
      </Pressable>

      <View style={styles.between}>
        {CATS.map(([name, id]) => (
          <Pressable key={name} onPress={() => router.push({ pathname: '/explore', params: { category: name } })} style={{ alignItems: 'center', gap: 8, width: 64 }}>
            <Image source={img(id)} style={{ width: 64, height: 64, borderRadius: 32 }} contentFit="cover" />
            <T v="caption" lines={1}>{name === 'Brows & lashes' ? 'Lashes' : name}</T>
          </Pressable>
        ))}
      </View>

      {next && (
        <Pressable onPress={() => router.push('/bookings')} style={[styles.row, { backgroundColor: color.brand, borderRadius: radius.lg, padding: 16, gap: 14 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="overline" c={color.onBrand}>{(next.status === 'PENDING' ? 'AWAITING CONFIRMATION · ' : 'UP NEXT · ') + day(next.start).toUpperCase() + ' · ' + time(next.start)}</T>
            <T v="title" c={color.onBrand} lines={1}>{next.service.name} with {next.professional.name}</T>
            <T v="small" c={color.onBrand}>{next.venue.name} · {next.venue.extra}</T>
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' }}>
            <ChevronRight size={20} color={color.brand} />
          </View>
        </Pressable>
      )}

      <Section title="Recommended near you" action="See all" onAction={() => router.push('/explore')} />
      {venues.error && <ErrorNote message={venues.error} onRetry={venues.reload} />}
      {!venues.data && !venues.error ? <Loading /> : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16 }} style={{ marginHorizontal: -space.lg }} contentInset={{ left: space.lg }}>
          <View style={{ width: space.lg - 16 }} />
          {venues.data?.slice(0, 6).map((v) => <VenueCardV key={v.id} v={v} onPress={() => router.push(`/venue/${v.id}`)} />)}
          <View style={{ width: space.lg - 16 }} />
        </ScrollView>
      )}

      {deals.length > 0 && (
        <>
          <Section title="Off-peak deals · up to 15% off" />
          <T v="small" c={color.textSecondary} style={{ marginTop: -12 }}>Weekday slots from 1–4 PM are automatically discounted.</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16 }} style={{ marginHorizontal: -space.lg }}>
            <View style={{ width: space.lg - 16 }} />
            {deals.map((v) => <VenueCardV key={v.id} v={v} width={200} onPress={() => router.push(`/venue/${v.id}`)} />)}
            <View style={{ width: space.lg - 16 }} />
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

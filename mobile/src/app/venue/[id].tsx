import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronLeft, Clock, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, BottomBar, Button, Chip, ErrorNote, IconBtn, Loading, Rating, T, styles } from '@/components/ui';
import { Service, VenueDetail } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { duration, money } from '@/lib/format';
import { color, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

export default function Venue() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, reload } = useFetch<VenueDetail>(`/api/venues/${id}`);
  const { set, reset } = useDraft();
  const [cat, setCat] = useState('All');
  const [picked, setPicked] = useState<Service | null>(null);

  const cats = useMemo(() => ['All', ...new Set((data?.services ?? []).map((s) => s.category))], [data]);
  const services = (data?.services ?? []).filter((s) => cat === 'All' || s.category === cat);

  if (error) return <SafeAreaView style={{ flex: 1, padding: 16 }}><ErrorNote message={error} onRetry={reload} /></SafeAreaView>;
  if (!data) return <SafeAreaView style={{ flex: 1 }}><Loading /></SafeAreaView>;
  const v = data.venue;

  const book = () => {
    if (!picked) return;
    reset();
    set({ venue: v, service: picked });
    router.push({ pathname: '/book/pro', params: { venueId: String(v.id) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.surface }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Image source={v.coverUrl} style={{ width: '100%', height: 300 }} contentFit="cover" transition={200} />
          <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 16, right: 16 }}>
            <IconBtn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ marginTop: 8 }}>
              <ChevronLeft size={20} color={color.icon} />
            </IconBtn>
          </SafeAreaView>
          <View style={{ marginTop: -20, backgroundColor: color.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: space.lg, gap: space.lg }}>
            <View style={{ gap: 6 }}>
              <T v="h1">{v.name}</T>
              <Rating score={v.rating} count={v.reviewCount} />
              <View style={styles.row4}>
                <Clock size={14} color={v.openNow ? color.success : color.textTertiary} />
                <T v="small" c={v.openNow ? color.success : color.textTertiary}>{v.openNow ? `Open until ${fmt(v.closesAt)}` : `Opens ${fmt(data.opensAt)}`}</T>
                <T v="small" c={color.textSecondary}> · {v.address}, {v.neighborhood}</T>
              </View>
            </View>
            <View style={[styles.row, { flexWrap: 'wrap' }]}>
              <Badge label="Verified pros" />
              {v.offPeakDeals && <Badge label="Off-peak deals" tone="accent" />}
              {v.mobileService && <Badge label="Mobile service" tone="neutral" />}
            </View>
            {data.description ? <T c={color.textSecondary}>{data.description}</T> : null}
            <T v="h3">Services</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {cats.map((c) => <Chip key={c} label={c === 'All' ? 'All services' : c} selected={cat === c} onPress={() => setCat(c)} />)}
            </ScrollView>
            <View>
              {services.map((s) => {
                const on = picked?.id === s.id;
                return (
                  <Pressable key={s.id} onPress={() => setPicked(on ? null : s)} style={[styles.row, { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: color.border, gap: 12 }]}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T v="title">{s.name}</T>
                      <T v="small" c={color.textSecondary}>{duration(s.durationMin)} · {s.category}</T>
                      <T v="bodyStrong">{money(s.priceCents)}</T>
                    </View>
                    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.brand : 'transparent', borderWidth: on ? 0 : 1, borderColor: color.borderStrong }}>
                      {on ? <Check size={18} color={color.onBrand} /> : <Plus size={18} color={color.icon} />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <T v="h3">Team</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
              {data.professionals.map((p) => (
                <View key={p.id} style={{ alignItems: 'center', gap: 4, width: 84 }}>
                  <Image source={p.avatarUrl} style={{ width: 64, height: 64, borderRadius: 32 }} />
                  <T v="bodyStrong">{p.displayName}</T>
                  <T v="caption" c={color.textSecondary} lines={1}>{p.title}</T>
                </View>
              ))}
            </ScrollView>
            <View style={{ height: 24 }} />
          </View>
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: color.surface }}>
          <BottomBar>
            <View style={{ flex: 1 }}>
              <T v="caption" c={color.textSecondary}>{picked ? `${picked.name} · ${duration(picked.durationMin)}` : 'Select a service'}</T>
              <T v="numberM">{picked ? money(picked.priceCents) : `from ${money(v.fromPriceCents)}`}</T>
            </View>
            <Button size="l" label="Book now" disabled={!picked} onPress={book} />
          </BottomBar>
        </SafeAreaView>
      </View>
    </View>
  );
}

const fmt = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

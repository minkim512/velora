import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar, Button, Empty, ErrorNote, Loading, Screen, Steps, T, TopBar, styles } from '@/components/ui';
import { Availability, Slot } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { addDays, dayTime, money, ymd, ZONE } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const wd = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, weekday: 'short' });
const dn = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, day: 'numeric' });
const mo = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, month: 'long', year: 'numeric' });
const hour = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', hour12: false });

export default function SelectTime() {
  const { draft, set } = useDraft();
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)), []);
  const [date, setDate] = useState(ymd(days[0]));
  const s = draft.service;
  const path = s && draft.venue
    ? `/api/venues/${draft.venue.id}/availability?serviceId=${s.id}&date=${date}${draft.pro ? `&professionalId=${draft.pro.id}` : ''}`
    : null;
  const { data, error, loading, reload } = useFetch<Availability>(path);
  if (!s || !draft.venue) return <Screen><TopBar /><T>Start from a venue to book.</T></Screen>;

  const groups: [string, Slot[]][] = [['Morning', []], ['Afternoon', []], ['Evening', []]];
  for (const sl of data?.slots ?? []) {
    const h = Number(hour.format(new Date(sl.start)));
    groups[h < 12 ? 0 : h < 17 ? 1 : 2][1].push(sl);
  }
  const anyFree = (data?.slots ?? []).some((x) => x.available);
  const picked = draft.slot;

  return (
    <Screen pad={false} footer={
      <SafeAreaView edges={['bottom']}>
        <BottomBar>
          <View style={{ flex: 1 }}>
            <T v="caption" c={color.textSecondary}>{picked ? dayTime(picked.start) : 'Pick a time'}</T>
            <T v="numberM">{money(s.priceCents - (picked?.discountCents ?? 0))}</T>
          </View>
          <Button label="Continue" disabled={!picked} onPress={() => router.push('/book/review')} />
        </BottomBar>
      </SafeAreaView>
    }>
      <TopBar title="Select time" />
      <View style={{ paddingHorizontal: space.lg, gap: space.lg }}>
        <Steps step={2} />
        <View style={[styles.row, { backgroundColor: color.canvas, borderRadius: radius.lg, padding: 12 }]}>
          {draft.pro ? <Image source={draft.pro.avatarUrl} style={{ width: 36, height: 36, borderRadius: 18 }} /> : null}
          <View style={{ flex: 1 }}>
            <T v="bodyStrong">{draft.pro ? draft.pro.displayName : 'Any professional'}</T>
            <T v="caption" c={color.textSecondary}>{s.name}</T>
          </View>
          <Pressable onPress={() => router.back()}><T v="bodyStrong" c={color.textBrand}>Change</T></Pressable>
        </View>
        <T v="h3">{mo.format(new Date(`${date}T12:00:00Z`))}</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => {
            const key = ymd(d);
            const on = key === date;
            return (
              <Pressable key={key} onPress={() => { setDate(key); set({ slot: undefined }); }}
                style={{ width: 52, paddingVertical: 10, borderRadius: radius.lg, alignItems: 'center', gap: 2, borderWidth: 1,
                  borderColor: on ? color.brand : color.border, backgroundColor: on ? color.brand : color.surface }}>
                <T v="caption" c={on ? color.onBrand : color.textSecondary}>{wd.format(d)}</T>
                <T v="numberM" c={on ? color.onBrand : color.text}>{dn.format(d)}</T>
              </Pressable>
            );
          })}
        </ScrollView>
        {error && <ErrorNote message={error} onRetry={reload} />}
        {loading && !data ? <Loading /> : (data?.slots.length ?? 0) === 0 ? (
          <Empty title={draft.pro ? `${draft.pro.displayName} isn’t working this day` : 'Closed this day'} body="Pick another date above." />
        ) : !anyFree ? (
          <Empty title="Fully booked" body="Try another day or choose “Any professional”." />
        ) : groups.filter(([, l]) => l.length).map(([title, list]) => (
          <View key={title} style={{ gap: 10 }}>
            <T v="bodyStrong" c={color.textSecondary}>{title}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {list.map((sl) => {
                const on = picked?.start === sl.start;
                return (
                  <Pressable key={sl.start} disabled={!sl.available} onPress={() => set({ slot: sl })}
                    style={{ width: '31%', height: 44, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
                      borderColor: on ? color.brand : color.border, backgroundColor: on ? color.brand : sl.available ? color.surface : color.subtle }}>
                    <T v="bodyStrong" c={on ? color.onBrand : sl.available ? color.text : color.textTertiary}
                      style={!sl.available ? { textDecorationLine: 'line-through' } : undefined}>{sl.label.replace(' AM', '').replace(' PM', '')}</T>
                    {sl.deal && sl.available && <T v="caption" c={on ? color.onBrand : color.accentText}>-15%</T>}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <T v="caption" c={color.textTertiary}>Times in New York time. Weekday 1–4 PM slots are 15% off.</T>
      </View>
    </Screen>
  );
}

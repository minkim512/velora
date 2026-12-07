import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ErrorNote, Screen, StatusBadge, T, styles } from '@/components/ui';
import { Booking } from '@/lib/api';
import { addDays, money, time, ymd, ZONE } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const HOUR_PX = 64;
const START = 8;
const END = 21;
const wd = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, weekday: 'short' });
const dn = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, day: 'numeric' });
const mo = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, month: 'long' });
const hm = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', minute: 'numeric', hour12: false });

const minutesOfDay = (iso: string) => {
  const [h, m] = hm.format(new Date(iso)).split(':').map(Number);
  return (h % 24) * 60 + m;
};

const TONE: Record<string, [string, string]> = {
  CONFIRMED: [color.brandSubtle, color.brand],
  COMPLETED: [color.successBg, color.success],
  PENDING: [color.warningBg, color.warning],
  CANCELLED: [color.subtle, color.textTertiary],
};

export default function CalendarScreen() {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(new Date(), i - 1)), []);
  const [date, setDate] = useState(ymd(new Date()));
  const { data, error, reload } = useFetch<Booking[]>(`/api/pro/calendar?date=${date}`);
  const total = (data ?? []).filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED').reduce((s, b) => s + b.totalCents, 0);
  const nowMin = date === ymd(new Date()) ? minutesOfDay(new Date().toISOString()) : null;

  return (
    <Screen>
      <View style={[styles.between, { paddingTop: space.sm }]}>
        <T v="h1">{mo.format(new Date(`${date}T12:00:00Z`))}</T>
        <T v="bodyStrong" c={color.textSecondary}>{(data ?? []).filter((b) => b.status !== 'CANCELLED').length} appts · {money(total)}</T>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d) => {
          const k = ymd(d);
          const on = k === date;
          return (
            <Pressable key={k} onPress={() => setDate(k)} style={{ width: 52, paddingVertical: 10, borderRadius: radius.lg, alignItems: 'center', borderWidth: 1,
              borderColor: on ? color.brand : color.border, backgroundColor: on ? color.brand : color.surface }}>
              <T v="caption" c={on ? color.onBrand : color.textSecondary}>{wd.format(d)}</T>
              <T v="numberM" c={on ? color.onBrand : color.text}>{dn.format(d)}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      {error && <ErrorNote message={error} onRetry={reload} />}
      <View style={{ height: (END - START) * HOUR_PX + 8 }}>
        {Array.from({ length: END - START + 1 }, (_, i) => (
          <View key={i} style={{ position: 'absolute', top: i * HOUR_PX, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' }}>
            <T v="caption" c={color.textTertiary} style={{ width: 52 }}>{((START + i + 11) % 12) + 1} {START + i < 12 ? 'AM' : 'PM'}</T>
            <View style={{ flex: 1, height: 1, backgroundColor: color.subtle }} />
          </View>
        ))}
        {(data ?? []).filter((b) => b.status !== 'DECLINED').map((b) => {
          const top = ((minutesOfDay(b.start) - START * 60) / 60) * HOUR_PX + 8;
          const h = Math.max(((minutesOfDay(b.end) - minutesOfDay(b.start)) / 60) * HOUR_PX - 4, 40);
          const [bg, bar] = TONE[b.status] ?? TONE.CONFIRMED;
          return (
            <View key={b.id} style={{ position: 'absolute', top, left: 56, right: 0, height: h, backgroundColor: bg, borderRadius: radius.md, padding: 8, flexDirection: 'row', gap: 8, overflow: 'hidden' }}>
              <View style={{ width: 3, borderRadius: 2, backgroundColor: bar }} />
              <View style={{ flex: 1 }}>
                <View style={styles.between}>
                  <T v="bodyStrong" lines={1} style={{ flex: 1 }} c={b.status === 'CANCELLED' ? color.textTertiary : color.text}>{b.customer.name}</T>
                  {h > 56 && <StatusBadge status={b.status} />}
                </View>
                <T v="caption" c={color.textSecondary} lines={1}>{time(b.start)} – {time(b.end)} · {b.service.name}</T>
              </View>
            </View>
          );
        })}
        {nowMin !== null && nowMin > START * 60 && nowMin < END * 60 && (
          <View style={{ position: 'absolute', top: ((nowMin - START * 60) / 60) * HOUR_PX + 8, left: 50, right: 0, height: 2, backgroundColor: color.accent }} />
        )}
      </View>
    </Screen>
  );
}

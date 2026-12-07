import { router } from 'expo-router';
import { View } from 'react-native';
import { RequestCard } from '@/components/RequestCard';
import { Avatar, Badge, ErrorNote, Loading, Screen, Section, T, styles } from '@/components/ui';
import { ProDashboard } from '@/lib/api';
import { longDay, money, relative, time } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';
import { useState } from 'react';

export default function Today() {
  const { data: d, error, loading, reload } = useFetch<ProDashboard>('/api/pro/dashboard');
  const [msg, setMsg] = useState<string | null>(null);
  if (error) return <Screen><ErrorNote message={error} onRetry={reload} /></Screen>;
  if (!d) return <Screen><Loading /></Screen>;
  const pct = Math.min(1, d.earningsTodayCents / Math.max(1, d.goalCents));

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <View style={[styles.between, { paddingTop: space.sm }]}>
        <View>
          <T v="caption" c={color.textTertiary}>{longDay(new Date().toISOString())}</T>
          <T v="h2">Hi, {d.name}</T>
        </View>
        <Avatar uri={d.avatarUrl} size={40} />
      </View>

      <View style={{ backgroundColor: color.inverse, borderRadius: radius.xl, padding: 20, gap: 12 }}>
        <View style={styles.between}>
          <T v="overline" c={color.onBrand}>TODAY’S EARNINGS</T>
          <Badge label={pct >= 0.7 ? 'On track' : 'Room to grow'} tone={pct >= 0.7 ? 'brand' : 'neutral'} />
        </View>
        <T v="display" c={color.onBrand}>{money(d.earningsTodayCents, { cents: true })}</T>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: color.textSecondary }}>
          <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: color.accent }} />
        </View>
        <T v="small" c={color.onBrand}>{Math.round(pct * 100)}% of your {money(d.goalCents)} daily goal · after 10% platform fee</T>
      </View>

      <View style={[styles.row, { gap: 10 }]}>
        {[[String(d.appointmentsToday), 'Appointments'], [String(d.pendingCount), 'Requests'], [`${Number(d.rating).toFixed(1)} ★`, `${d.reviewCount} reviews`]].map(([v, l]) => (
          <View key={l} style={{ flex: 1, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: color.border, gap: 2 }}>
            <T v="numberM">{v}</T><T v="caption" c={color.textSecondary}>{l}</T>
          </View>
        ))}
      </View>

      {msg && <View style={{ backgroundColor: color.brandSubtle, padding: 12, borderRadius: radius.md }}><T c={color.textBrand}>{msg}</T></View>}
      <Section title="Needs your response" action={d.pendingCount > 0 ? 'See all' : undefined} onAction={() => router.push('/pro/requests')} />
      {d.requests.length === 0 ? <T c={color.textSecondary}>You’re all caught up.</T>
        : d.requests.map((b) => <RequestCard key={b.id} b={b} onDone={(m) => { setMsg(m); reload(); }} />)}

      <Section title="Up next" action="Calendar" onAction={() => router.push('/calendar')} />
      {d.upNext.length === 0 ? <T c={color.textSecondary}>No upcoming appointments.</T> : d.upNext.map((b, i) => (
        <View key={b.id} style={[styles.row, { gap: 12, alignItems: 'flex-start' }]}>
          <View style={{ width: 64 }}>
            <T v="bodyStrong">{time(b.start)}</T>
            <T v="caption" c={color.textTertiary}>{new Date(b.start).toDateString() === new Date().toDateString() ? 'Today' : new Date(b.start).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/New_York' })}</T>
          </View>
          <View style={[styles.row, { flex: 1, padding: 12, borderRadius: 12, backgroundColor: i === 0 ? color.brandSubtle : color.canvas, borderWidth: i === 0 ? 1 : 0, borderColor: color.brand }]}>
            <View style={{ width: 4, height: 36, borderRadius: 2, backgroundColor: i === 0 ? color.brand : color.accent }} />
            <View style={{ flex: 1 }}><T v="bodyStrong">{b.customer.name}</T><T v="caption" c={color.textSecondary}>{b.service.name}</T></View>
            {i === 0 && <Badge label={relative(b.start)} />}
          </View>
        </View>
      ))}
    </Screen>
  );
}

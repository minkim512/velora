import { ArrowDownToLine, ArrowUpRight, CreditCard } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorNote, Loading, Screen, Section, T, styles } from '@/components/ui';
import { api, ApiError, ProEarnings } from '@/lib/api';
import { day, money, ymd } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

export default function Earnings() {
  const { data: e, error, loading, reload, setData } = useFetch<ProEarnings>('/api/pro/earnings');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (error) return <Screen><ErrorNote message={error} onRetry={reload} /></Screen>;
  if (!e) return <Screen><Loading /></Screen>;
  const max = Math.max(1, ...e.week.map((d) => d.cents));
  const delta = e.previousWeekTotalCents ? ((e.weekTotalCents - e.previousWeekTotalCents) / e.previousWeekTotalCents) * 100 : 0;
  const todayIdx = e.week.findIndex((d) => d.date === ymd(new Date()));

  const payout = async () => {
    setBusy(true);
    try { setData(await api<ProEarnings>('/api/pro/payouts', { method: 'POST' })); setMsg('Payout sent — it usually lands within 30 minutes.'); }
    catch (err) { setMsg(err instanceof ApiError ? err.message : 'Payout failed.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <T v="h1" style={{ marginTop: space.sm }}>Earnings</T>
      <View style={{ backgroundColor: color.brandSubtle, borderWidth: 1, borderColor: color.brand, borderRadius: radius.xl, padding: 20, gap: 12 }}>
        <T c={color.textBrand}>Available to pay out</T>
        <T v="display">{money(e.availableCents, { cents: true })}</T>
        <T v="small" c={color.textSecondary}>Next automatic payout: {day(e.nextAutomaticPayout + 'T15:00:00Z')} to bank •••• 1183</T>
        <Button full label="Instant payout" loading={busy} disabled={e.availableCents <= 0} onPress={payout} />
      </View>
      {msg && <View style={{ backgroundColor: color.brandSubtle, padding: 12, borderRadius: radius.md }}><T c={color.textBrand}>{msg}</T></View>}
      <View style={[styles.card]}>
        <View style={styles.between}>
          <View><T c={color.textSecondary}>This week</T><T v="numberL">{money(e.weekTotalCents)}</T></View>
          {e.previousWeekTotalCents > 0 && (
            <View style={styles.row4}>
              <ArrowUpRight size={14} color={delta >= 0 ? color.success : color.danger} style={delta < 0 ? { transform: [{ rotate: '90deg' }] } : undefined} />
              <T v="caption" c={delta >= 0 ? color.success : color.danger}>{delta >= 0 ? '+' : ''}{delta.toFixed(0)}% vs last week</T>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 130 }}>
          {e.week.map((d, i) => (
            <View key={d.date} style={{ alignItems: 'center', gap: 6 }}>
              <View style={{ width: 28, height: Math.max(4, (d.cents / max) * 100), borderRadius: 6, backgroundColor: i === todayIdx ? color.brand : color.subtle }} />
              <T v="caption" c={i === todayIdx ? color.textBrand : color.textTertiary}>{d.label[0]}</T>
            </View>
          ))}
        </View>
      </View>
      <Section title="Recent activity" />
      {e.activity.map((a, i) => (
        <View key={i} style={[styles.row, { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.subtle, gap: 12 }]}>
          <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: a.type === 'PAYOUT' ? color.subtle : color.successBg }}>
            {a.type === 'PAYOUT' ? <ArrowDownToLine size={16} color={color.icon} /> : <CreditCard size={16} color={color.success} />}
          </View>
          <View style={{ flex: 1 }}><T v="bodyStrong" lines={1}>{a.title}</T><T v="caption" c={color.textSecondary}>{day(a.at)} · {a.subtitle}</T></View>
          <T v="bodyStrong" c={a.amountCents < 0 ? color.textSecondary : color.success}>{a.amountCents < 0 ? '' : '+'}{money(a.amountCents, { cents: true })}</T>
        </View>
      ))}
    </Screen>
  );
}

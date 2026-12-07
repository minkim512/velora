import { router } from 'expo-router';
import { LogOut, Navigation, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Button, ErrorNote, Screen, Section, T, styles } from '@/components/ui';
import { api, ApiError, Hours, Service } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { duration, money } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const fmt = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const PRESETS: [string, string][] = [['09:00', '18:00'], ['10:00', '19:00'], ['11:00', '20:00']];

export default function Settings() {
  const { logout } = useAuth();
  const hoursQ = useFetch<Hours[]>('/api/pro/hours');
  const services = useFetch<Service[]>('/api/pro/services');
  const settings = useFetch<{ autoAcceptReturning: boolean; dailyGoalCents: number }>('/api/pro/settings');
  const [hours, setHours] = useState<Hours[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { if (hoursQ.data) { setHours(hoursQ.data); setDirty(false); } }, [hoursQ.data]);

  const update = (i: number, patch: Partial<Hours>) => { setHours((h) => h.map((x, j) => (j === i ? { ...x, ...patch } : x))); setDirty(true); };
  const save = async () => {
    setBusy(true);
    try { hoursQ.setData(await api<Hours[]>('/api/pro/hours', { method: 'PUT', body: hours })); setMsg('Working hours saved — clients see the new times right away.'); }
    catch (e) { setMsg(e instanceof ApiError ? e.message : 'Could not save.'); }
    finally { setBusy(false); }
  };
  const toggleAuto = async (v: boolean) => {
    settings.setData(settings.data ? { ...settings.data, autoAcceptReturning: v } : null);
    await api('/api/pro/settings', { method: 'PUT', body: { ...settings.data, autoAcceptReturning: v } }).catch(() => settings.reload());
  };

  return (
    <Screen>
      <T v="h1" style={{ marginTop: space.sm }}>Services & hours</T>
      {msg && <View style={{ backgroundColor: color.brandSubtle, padding: 12, borderRadius: radius.md }}><T c={color.textBrand}>{msg}</T></View>}
      <Section title="Working hours" />
      {hoursQ.error && <ErrorNote message={hoursQ.error} onRetry={hoursQ.reload} />}
      <View>
        {hours.map((h, i) => (
          <View key={h.dayOfWeek} style={[styles.row, { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.subtle }]}>
            <T v="bodyStrong" style={{ width: 96 }}>{DAYS[h.dayOfWeek - 1]}</T>
            <Pressable disabled={!h.active} style={{ flex: 1 }} onPress={() => {
              const idx = PRESETS.findIndex(([s, e]) => s === h.start.slice(0, 5) && e === h.end.slice(0, 5));
              const [s, e] = PRESETS[(idx + 1) % PRESETS.length];
              update(i, { start: s, end: e });
            }}>
              <T c={h.active ? color.textSecondary : color.textTertiary}>{h.active ? `${fmt(h.start)} – ${fmt(h.end)}` : 'Closed'}</T>
            </Pressable>
            <Switch value={h.active} onValueChange={(v) => update(i, { active: v })} trackColor={{ true: color.brand, false: color.subtle }} thumbColor={color.surface} />
          </View>
        ))}
      </View>
      <T v="caption" c={color.textTertiary} style={{ marginTop: -8 }}>Tap the hours to cycle presets. Existing bookings are kept.</T>
      {dirty && <Button full label="Save hours" loading={busy} onPress={save} />}

      <View style={[styles.row, { backgroundColor: color.canvas, borderRadius: radius.lg, padding: 14, gap: 12 }]}>
        <Sparkles size={20} color={color.brand} />
        <View style={{ flex: 1 }}><T v="bodyStrong">Auto-accept returning clients</T><T v="caption" c={color.textSecondary}>Skip approval for clients you’ve served before</T></View>
        <Switch value={!!settings.data?.autoAcceptReturning} onValueChange={toggleAuto} trackColor={{ true: color.brand, false: color.subtle }} thumbColor={color.surface} />
      </View>
      <View style={[styles.row, { backgroundColor: color.canvas, borderRadius: radius.lg, padding: 14, gap: 12 }]}>
        <Navigation size={20} color={color.brand} />
        <View style={{ flex: 1 }}><T v="bodyStrong">Off-peak pricing</T><T v="caption" c={color.textSecondary}>Weekday 1–4 PM slots are 15% off to fill quiet hours</T></View>
      </View>

      <Section title="Your services" />
      {(services.data ?? []).map((s) => (
        <View key={s.id} style={[styles.card, styles.row, { padding: 14 }]}>
          <View style={{ flex: 1 }}><T v="bodyStrong">{s.name}</T><T v="caption" c={color.textSecondary}>{duration(s.durationMin)} · {s.category}</T></View>
          <T v="bodyStrong">{money(s.priceCents)}</T>
        </View>
      ))}
      <Pressable onPress={async () => { await logout(); router.replace('/login'); }} style={[styles.row, { paddingVertical: 8 }]}>
        <LogOut size={20} color={color.danger} /><T v="bodyStrong" c={color.danger}>Sign out</T>
      </Pressable>
    </Screen>
  );
}

import { Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, Booking } from '@/lib/api';
import { dayTime, money, relative } from '@/lib/format';
import { color, shadow } from '@/lib/theme';
import { Avatar, Button, T, styles } from './ui';

/** Incoming booking request with Accept / Decline. */
export function RequestCard({ b, onDone }: { b: Booking; onDone: (msg: string) => void }) {
  const [busy, setBusy] = useState<'a' | 'd' | null>(null);
  const act = async (accept: boolean) => {
    setBusy(accept ? 'a' : 'd');
    try {
      await api(`/api/pro/bookings/${b.id}/${accept ? 'accept' : 'decline'}`, { method: 'POST' });
      onDone(accept ? `Accepted — ${b.customer.name} has been notified.` : 'Request declined and the card hold released.');
    } catch (e) {
      onDone(e instanceof ApiError ? e.message : 'Could not update the request.');
    } finally {
      setBusy(null);
    }
  };
  return (
    <View style={[styles.card, shadow.sm]}>
      <View style={styles.between}>
        <View style={styles.row4}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color.accent }} />
          <T v="overline" c={color.accentText}>NEW REQUEST</T>
        </View>
        {b.respondBy && <T v="caption" c={color.textTertiary}>Reply {relative(b.respondBy)}</T>}
      </View>
      <View style={[styles.row, { gap: 12 }]}>
        <Avatar uri={b.customer.imageUrl} size={44} />
        <View style={{ flex: 1 }}>
          <T v="title">{b.customer.name}</T>
          <T v="small" c={color.textSecondary}>{b.service.name} · {b.service.extra}</T>
        </View>
        <T v="numberM">{money(b.totalCents)}</T>
      </View>
      <View style={styles.row4}><Calendar size={16} color={color.iconMuted} /><T c={color.textSecondary}>{dayTime(b.start)}</T></View>
      {b.note ? <T v="small" c={color.textSecondary}>“{b.note}”</T> : null}
      <View style={[styles.row, { gap: 8 }]}>
        <Button size="s" kind="secondary" label="Decline" style={{ flex: 1 }} loading={busy === 'd'} onPress={() => act(false)} />
        <Button size="s" label="Accept" style={{ flex: 1 }} loading={busy === 'a'} onPress={() => act(true)} />
      </View>
    </View>
  );
}

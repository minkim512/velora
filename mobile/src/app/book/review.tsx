import { Image } from 'expo-image';
import { router } from 'expo-router';
import { MessageCircle, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Divider, ErrorNote, Screen, Steps, T, TopBar, styles } from '@/components/ui';
import { api, ApiError, Booking } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { addDays, dayTime, money, time } from '@/lib/format';
import { color, font, radius, space } from '@/lib/theme';

const CARDS = [
  { id: 'pm_card_visa', label: 'Visa •••• 4242', sub: 'Test card · always succeeds' },
  { id: 'pm_card_declined', label: 'Visa •••• 0002', sub: 'Test card · always declined' },
];

export default function Review() {
  const { draft, set } = useDraft();
  const [card, setCard] = useState(CARDS[0].id);
  const [note, setNote] = useState(draft.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { venue, service, slot, pro } = draft;
  if (!venue || !service || !slot) return <Screen><TopBar /><T>Start from a venue to book.</T></Screen>;

  const end = new Date(new Date(slot.start).getTime() + service.durationMin * 60000).toISOString();
  const total = service.priceCents - slot.discountCents;
  const freeUntil = addDays(new Date(slot.start), -1).toISOString();

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const b = await api<Booking>('/api/bookings', {
        method: 'POST',
        body: { serviceId: service.id, professionalId: pro?.id ?? slot.professionalId, start: slot.start, note: note || undefined, paymentMethod: card },
      });
      router.replace({ pathname: '/book/confirmed', params: { id: String(b.id) } });
    } catch (e) {
      const err = e instanceof ApiError ? e : null;
      setError(err?.message ?? 'Could not complete the booking.');
      if (err?.code === 'SLOT_TAKEN') set({ slot: undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen pad={false} footer={
      <SafeAreaView edges={['bottom']} style={{ borderTopWidth: 1, borderTopColor: color.border, padding: space.lg, gap: 8 }}>
        {error && <ErrorNote message={error} onRetry={error.includes('booked') ? () => router.back() : undefined} />}
        <Button size="l" full label={`Confirm & pay ${money(total)}`} loading={busy} onPress={confirm} />
        <View style={[styles.row4, { justifyContent: 'center' }]}>
          <ShieldCheck size={12} color={color.iconMuted} />
          <T v="caption" c={color.textTertiary}>Your card is only charged after the appointment · test mode</T>
        </View>
      </SafeAreaView>
    }>
      <TopBar title="Review & pay" />
      <View style={{ paddingHorizontal: space.lg, gap: space.lg, paddingBottom: space.xl }}>
        <Steps step={3} />
        <View style={[styles.row, { borderWidth: 1, borderColor: color.border, borderRadius: radius.lg, padding: 14, gap: 12 }]}>
          <Image source={venue.coverUrl} style={{ width: 64, height: 64, borderRadius: radius.md }} />
          <View style={{ flex: 1, gap: 3 }}>
            <T v="title">{venue.name}</T>
            <T v="small" c={color.textSecondary}>{dayTime(slot.start)} – {time(end)}</T>
            <T v="small" c={color.textSecondary}>with {pro?.displayName ?? 'the first available pro'}</T>
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Line a={service.name} b={money(service.priceCents)} />
          {slot.discountCents > 0 && <Line a="Off-peak deal (15%)" b={`–${money(slot.discountCents)}`} accent />}
          <Divider />
          <View style={styles.between}><T v="title">Total</T><T v="title">{money(total)}</T></View>
          <T v="caption" c={color.textTertiary}>No booking fees. A hold is placed now and captured after your visit.</T>
        </View>
        <T v="h3">Payment method</T>
        {CARDS.map((c) => (
          <Pressable key={c.id} onPress={() => setCard(c.id)} style={[styles.row, { borderWidth: card === c.id ? 1.5 : 1, borderColor: card === c.id ? color.brand : color.border, borderRadius: radius.lg, padding: 14, gap: 12 }]}>
            <View style={{ width: 44, height: 30, borderRadius: 6, backgroundColor: color.inverse, alignItems: 'center', justifyContent: 'center' }}><T v="caption" c={color.onBrand}>VISA</T></View>
            <View style={{ flex: 1 }}><T v="bodyStrong">{c.label}</T><T v="caption" c={color.textSecondary}>{c.sub}</T></View>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: card === c.id ? 6 : 1.5, borderColor: card === c.id ? color.brand : color.borderStrong }} />
          </Pressable>
        ))}
        <View style={[styles.row, { backgroundColor: color.canvas, borderRadius: radius.lg, paddingHorizontal: 14 }]}>
          <MessageCircle size={18} color={color.iconMuted} />
          <TextInput value={note} onChangeText={(t) => { setNote(t); set({ note: t }); }} placeholder={`Add a note for ${pro?.displayName ?? 'your pro'} (optional)`}
            placeholderTextColor={color.textTertiary} style={{ flex: 1, height: 48, fontFamily: font.regular, fontSize: 14, color: color.text }} />
        </View>
        <View style={[styles.row, { backgroundColor: color.brandSubtle, borderRadius: radius.lg, padding: 14, alignItems: 'flex-start' }]}>
          <ShieldCheck size={18} color={color.brand} />
          <T v="small" c={color.textBrand} style={{ flex: 1 }}>Free cancellation until {dayTime(freeUntil)}. After that, 50% of the service price is charged.</T>
        </View>
      </View>
    </Screen>
  );
}

function Line({ a, b, accent }: { a: string; b: string; accent?: boolean }) {
  return (
    <View style={styles.between}>
      <T c={accent ? color.accentText : color.textSecondary}>{a}</T>
      <T c={accent ? color.accentText : color.text}>{b}</T>
    </View>
  );
}

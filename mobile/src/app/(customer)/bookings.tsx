import { router } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import { BookingCard } from '@/components/cards';
import { Button, Empty, ErrorNote, Loading, Screen, T, styles } from '@/components/ui';
import { api, ApiError, Booking } from '@/lib/api';
import { dayTime, money } from '@/lib/format';
import { color, font, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

export default function Bookings() {
  const { data, error, loading, reload } = useFetch<Booking[]>('/api/bookings');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const now = new Date();
  const upcoming = (data ?? []).filter((b) => (b.status === 'PENDING' || b.status === 'CONFIRMED') && new Date(b.end) > now)
    .sort((a, b) => a.start.localeCompare(b.start));
  const past = (data ?? []).filter((b) => !upcoming.includes(b));
  const list = tab === 'upcoming' ? upcoming : past;

  const cancel = (b: Booking) => setCancelling(b);
  const doCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try { await api(`/api/bookings/${cancelling.id}/cancel`, { method: 'POST' }); setMsg('Booking cancelled.'); reload(); }
    catch (e) { setMsg(e instanceof ApiError ? e.message : 'Could not cancel.'); }
    finally { setBusy(false); setCancelling(null); }
  };
  const freeCancel = cancelling ? new Date(cancelling.freeCancellationUntil) > now || cancelling.status === 'PENDING' : true;

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <T v="h1" style={{ marginTop: space.sm }}>Bookings</T>
      <View style={{ flexDirection: 'row', backgroundColor: color.subtle, borderRadius: 12, padding: 4 }}>
        {(['upcoming', 'past'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 }, tab === t && { backgroundColor: color.surface }]}>
            <T v="bodyStrong" c={tab === t ? color.text : color.textSecondary}>{t === 'upcoming' ? `Upcoming (${upcoming.length})` : 'Past'}</T>
          </Pressable>
        ))}
      </View>
      {msg && <View style={{ backgroundColor: color.brandSubtle, padding: 12, borderRadius: radius.md }}><T c={color.textBrand}>{msg}</T></View>}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!data && !error ? <Loading /> : list.length === 0 ? (
        <Empty title={tab === 'upcoming' ? 'No upcoming visits' : 'No past visits yet'} body="Find something you’ll love." action={<Button label="Explore venues" onPress={() => router.push('/explore')} />} />
      ) : list.map((b) => (
        <BookingCard key={b.id} b={b} footer={
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {b.canCancel && <Button size="s" kind="secondary" label="Cancel" onPress={() => cancel(b)} />}
            {b.canCancel && <T v="caption" c={color.textTertiary} style={{ flex: 1 }}>{b.status === 'PENDING' ? 'Waiting for the pro to confirm' : `Free cancellation until ${dayTime(b.freeCancellationUntil)}`}</T>}
            {b.status === 'COMPLETED' && <Button size="s" kind="secondary" label="Rebook" onPress={() => router.push(`/venue/${b.venue.id}`)} />}
            {b.canReview && <Button size="s" kind="ghost" label="Leave a review" onPress={() => setReviewing(b)} />}
            {b.cancellationFeeCents > 0 && <T v="caption" c={color.danger}>Late-cancellation fee {money(b.cancellationFeeCents)}</T>}
          </View>
        } />
      ))}
      <Modal visible={!!cancelling} transparent animationType="fade" onRequestClose={() => setCancelling(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(18,22,27,0.4)', alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
          <View style={{ backgroundColor: color.surface, borderRadius: radius.xl, padding: space.xl, gap: space.md, width: '100%', maxWidth: 420 }}>
            <T v="h3">Cancel this booking?</T>
            <T c={color.textSecondary}>{freeCancel ? 'It’s free to cancel now — the hold on your card will be released.'
              : `This is within 24 hours of the appointment, so a 50% late fee (${money(Math.round((cancelling?.totalCents ?? 0) / 2))}) applies.`}</T>
            <View style={[styles.row, { justifyContent: 'flex-end', marginTop: 8 }]}>
              <Button size="s" kind="secondary" label="Keep booking" onPress={() => setCancelling(null)} />
              <Button size="s" kind="danger" label="Cancel booking" loading={busy} onPress={doCancel} />
            </View>
          </View>
        </View>
      </Modal>
      <ReviewSheet booking={reviewing} onClose={(done) => { setReviewing(null); if (done) { setMsg('Thanks — your review is live.'); reload(); } }} />
    </Screen>
  );
}

function ReviewSheet({ booking, onClose }: { booking: Booking | null; onClose: (done: boolean) => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!booking) return;
    setBusy(true);
    try { await api(`/api/bookings/${booking.id}/review`, { method: 'POST', body: { rating, comment } }); setComment(''); onClose(true); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not send review.'); }
    finally { setBusy(false); }
  };
  return (
    <Modal visible={!!booking} transparent animationType="slide" onRequestClose={() => onClose(false)}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(18,22,27,0.4)' }} onPress={() => onClose(false)} />
      <View style={{ backgroundColor: color.surface, padding: space.xl, gap: space.lg, borderTopLeftRadius: 20, borderTopRightRadius: 20, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <T v="h2">How was {booking?.service.name}?</T>
        <T c={color.textSecondary}>with {booking?.professional.name} at {booking?.venue.name}</T>
        <View style={[styles.row, { gap: 12 }]}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable key={i} onPress={() => setRating(i)} accessibilityLabel={`${i} stars`}>
              <Star size={36} color={color.star} fill={i <= rating ? color.star : 'transparent'} />
            </Pressable>
          ))}
        </View>
        <TextInput value={comment} onChangeText={setComment} multiline placeholder="What stood out? (optional)" placeholderTextColor={color.textTertiary}
          style={{ minHeight: 90, borderRadius: radius.lg, backgroundColor: color.subtle, padding: 14, fontFamily: font.regular, fontSize: 15, color: color.text, textAlignVertical: 'top' }} />
        {error && <ErrorNote message={error} />}
        <Button size="l" full label="Post review" loading={busy} onPress={submit} />
      </View>
    </Modal>
  );
}

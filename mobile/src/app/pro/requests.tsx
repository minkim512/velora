import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { BookingCard } from '@/components/cards';
import { RequestCard } from '@/components/RequestCard';
import { Empty, ErrorNote, Loading, Screen, T, TopBar } from '@/components/ui';
import { Booking } from '@/lib/api';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const TABS = [['PENDING', 'Pending'], ['ACCEPTED', 'Accepted'], ['DECLINED', 'Declined']] as const;

export default function Requests() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('PENDING');
  const { data, error, reload } = useFetch<Booking[]>(`/api/pro/requests?status=${tab}`);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Screen pad={false}>
      <TopBar title="Booking requests" />
      <View style={{ paddingHorizontal: space.lg, gap: 14, paddingBottom: space.x3 }}>
        <View style={{ flexDirection: 'row', backgroundColor: color.subtle, borderRadius: 12, padding: 4 }}>
          {TABS.map(([k, l]) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 }, tab === k && { backgroundColor: color.surface }]}>
              <T v="bodyStrong" c={tab === k ? color.text : color.textSecondary}>{l}</T>
            </Pressable>
          ))}
        </View>
        {msg && <View style={{ backgroundColor: color.brandSubtle, padding: 12, borderRadius: radius.md }}><T c={color.textBrand}>{msg}</T></View>}
        {error && <ErrorNote message={error} onRetry={reload} />}
        {!data ? <Loading /> : data.length === 0 ? <Empty title="Nothing here" body={tab === 'PENDING' ? 'New requests will show up here.' : undefined} />
          : data.map((b) => tab === 'PENDING'
            ? <RequestCard key={b.id} b={b} onDone={(m) => { setMsg(m); reload(); }} />
            : <BookingCard key={b.id} b={{ ...b, venue: { ...b.venue, name: b.customer.name }, service: { ...b.service } }} />)}
      </View>
    </Screen>
  );
}

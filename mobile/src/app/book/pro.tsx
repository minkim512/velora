import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Users } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar, Button, Loading, Rating, Screen, Steps, T, TopBar } from '@/components/ui';
import { Pro, VenueDetail } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { duration, money } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

export default function SelectPro() {
  const { draft, set } = useDraft();
  const { data } = useFetch<VenueDetail>(draft.venue ? `/api/venues/${draft.venue.id}` : null);
  if (!draft.service || !draft.venue) return <Screen><TopBar /><T>Start from a venue to book.</T></Screen>;
  const pros = (data?.professionals ?? []).filter((p) => p.serviceIds.includes(draft.service!.id));
  const choose = (p: Pro | null) => set({ pro: p, slot: undefined });

  return (
    <Screen pad={false} footer={
      <SafeAreaView edges={['bottom']}>
        <BottomBar>
          <View style={{ flex: 1 }}>
            <T v="caption" c={color.textSecondary}>{draft.pro ? `${draft.pro.displayName} · ${draft.pro.title}` : 'Any professional'}</T>
            <T v="numberM">{money(draft.service.priceCents)}</T>
          </View>
          <Button label="Continue" onPress={() => router.push('/book/time')} />
        </BottomBar>
      </SafeAreaView>
    }>
      <TopBar title="Select professional" />
      <View style={{ paddingHorizontal: space.lg, gap: space.lg }}>
        <Steps step={1} />
        <View style={{ gap: 4 }}>
          <T v="h2">Who would you like?</T>
          <T c={color.textSecondary}>{draft.service.name} · {duration(draft.service.durationMin)}</T>
        </View>
        {!data ? <Loading /> : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 11 }}>
            <Card selected={draft.pro === null || draft.pro === undefined} onPress={() => choose(null)}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' }}><Users size={28} color={color.brand} /></View>
              <T v="bodyStrong">Any pro</T>
              <T v="caption" c={color.textSecondary}>Earliest slot</T>
            </Card>
            {pros.map((p) => (
              <Card key={p.id} selected={draft.pro?.id === p.id} onPress={() => choose(p)}>
                <Image source={p.avatarUrl} style={{ width: 64, height: 64, borderRadius: 32 }} />
                <T v="bodyStrong">{p.displayName}</T>
                <T v="caption" c={color.textSecondary} lines={1}>{p.title}</T>
                <Rating score={p.rating} count={p.reviewCount} small />
              </Card>
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

function Card({ children, selected, onPress }: { children: React.ReactNode; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ width: '31.4%', minWidth: 104, alignItems: 'center', gap: 6, paddingVertical: 16, paddingHorizontal: 8, borderRadius: radius.lg,
      borderWidth: selected ? 1.5 : 1, borderColor: selected ? color.brand : color.border, backgroundColor: selected ? color.brandSubtle : color.surface }}>
      {children}
    </Pressable>
  );
}

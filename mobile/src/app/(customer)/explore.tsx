import { router, useLocalSearchParams } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { VenueCardH } from '@/components/cards';
import { Chip, Empty, ErrorNote, Loading, Screen, T, styles } from '@/components/ui';
import { VenueSummary } from '@/lib/api';
import { color, font, radius, space } from '@/lib/theme';
import { useFetch } from '@/lib/useFetch';

const CATS = ['All', 'Hair', 'Nails', 'Facials', 'Brows & lashes', 'Barber'];
type Sort = 'recommended' | 'rating' | 'price';

export default function Explore() {
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const [q, setQ] = useState(params.q ?? '');
  const [query, setQuery] = useState(params.q ?? '');
  const [cat, setCat] = useState(params.category ?? 'All');
  const [sort, setSort] = useState<Sort>('recommended');
  const [openNow, setOpenNow] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => { if (params.category) setCat(params.category); }, [params.category]);
  useEffect(() => { const t = setTimeout(() => setQuery(q), 300); return () => clearTimeout(t); }, [q]);

  const path = `/api/venues?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(cat !== 'All' ? { category: cat } : {}) }).toString()}`;
  const { data, error, loading, reload } = useFetch<VenueSummary[]>(path);

  const list = useMemo(() => {
    let l = [...(data ?? [])];
    if (openNow) l = l.filter((v) => v.openNow);
    if (mobile) l = l.filter((v) => v.mobileService);
    if (sort === 'rating') l.sort((a, b) => b.rating - a.rating);
    if (sort === 'price') l.sort((a, b) => a.fromPriceCents - b.fromPriceCents);
    return l;
  }, [data, openNow, mobile, sort]);

  return (
    <Screen>
      <View style={[styles.row, { height: 48, borderRadius: radius.lg, borderWidth: 1.5, borderColor: color.brand, paddingHorizontal: 16, marginTop: space.sm }]}>
        <Search size={20} color={color.brand} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search treatments or venues"
          placeholderTextColor={color.textTertiary}
          autoCorrect={false}
          style={{ flex: 1, fontFamily: font.regular, fontSize: 16, color: color.text, height: 46 }}
        />
        {q ? <Pressable onPress={() => setQ('')}><X size={18} color={color.iconMuted} /></Pressable> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -space.lg, paddingHorizontal: space.lg }}>
        {CATS.map((c) => <Chip key={c} label={c} selected={cat === c} onPress={() => setCat(c)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -space.lg, paddingHorizontal: space.lg, marginTop: -8 }}>
        <Chip label={sort === 'recommended' ? 'Sort: Recommended' : sort === 'rating' ? 'Sort: Top rated' : 'Sort: Lowest price'}
          onPress={() => setSort(sort === 'recommended' ? 'rating' : sort === 'rating' ? 'price' : 'recommended')} />
        <Chip label="Open now" selected={openNow} onPress={() => setOpenNow(!openNow)} />
        <Chip label="Mobile service" selected={mobile} onPress={() => setMobile(!mobile)} />
      </ScrollView>

      <T v="bodyStrong" c={color.textSecondary}>{loading && !data ? 'Searching…' : `${list.length} venue${list.length === 1 ? '' : 's'}${query ? ` for “${query}”` : ''}`}</T>
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!data && !error ? <Loading /> : list.length === 0 ? (
        <Empty title="No venues match" body="Try another treatment or clear the filters." />
      ) : (
        <View style={{ gap: 12 }}>
          {list.map((v) => <VenueCardH key={v.id} v={v} onPress={() => router.push(`/venue/${v.id}`)} />)}
        </View>
      )}
    </Screen>
  );
}

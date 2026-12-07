import { Image } from 'expo-image';
import { Calendar, Clock, Tag } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Booking, VenueSummary } from '@/lib/api';
import { day, money, time } from '@/lib/format';
import { color, radius, space } from '@/lib/theme';
import { Rating, StatusBadge, T, styles } from './ui';

export function VenueCardV({ v, onPress, width = 260 }: { v: VenueSummary; onPress: () => void; width?: number }) {
  return (
    <Pressable onPress={onPress} style={{ width, gap: 10 }}>
      <Image source={v.coverUrl} style={{ width, height: 170, borderRadius: radius.lg }} contentFit="cover" transition={200} />
      <View style={{ gap: 2 }}>
        <View style={styles.between}>
          <T v="title" lines={1} style={{ flex: 1 }}>{v.name}</T>
          <Rating score={v.rating} count={v.reviewCount} small />
        </View>
        <T v="small" c={color.textSecondary}>{v.category} · {v.neighborhood}</T>
      </View>
    </Pressable>
  );
}

export function VenueCardH({ v, onPress }: { v: VenueSummary; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { flexDirection: 'row', padding: 12, alignItems: 'center', opacity: pressed ? 0.9 : 1 }]}>
      <Image source={v.coverUrl} style={{ width: 88, height: 88, borderRadius: radius.md }} contentFit="cover" transition={200} />
      <View style={{ flex: 1, gap: 4 }}>
        <T v="title" lines={1}>{v.name}</T>
        <Rating score={v.rating} count={v.reviewCount} small />
        <T v="small" c={color.textSecondary} lines={1}>{v.category} · {v.neighborhood} · from {money(v.fromPriceCents)}</T>
        {v.offPeakDeals && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.accentSubtle, alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm }}>
            <Tag size={12} color={color.accentText} />
            <T v="caption" c={color.accentText}>Off-peak deals</T>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export function BookingCard({ b, onPress, footer }: { b: Booking; onPress?: () => void; footer?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[styles.card, { gap: space.md }]}>
      <View style={[styles.row, { gap: 12 }]}>
        <Image source={b.venue.imageUrl} style={{ width: 52, height: 52, borderRadius: radius.md }} contentFit="cover" />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="title" lines={1}>{b.venue.name}</T>
          <T v="small" c={color.textSecondary} lines={1}>{b.service.name} · {b.professional.name}</T>
        </View>
        <StatusBadge status={b.status} />
      </View>
      <View style={[styles.row, { backgroundColor: color.canvas, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, gap: 16 }]}>
        <View style={styles.row4}><Calendar size={16} color={color.icon} /><T v="bodyStrong">{day(b.start)}</T></View>
        <View style={styles.row4}><Clock size={16} color={color.icon} /><T v="bodyStrong">{time(b.start)}</T></View>
        <View style={{ flex: 1 }} />
        <T v="bodyStrong">{money(b.totalCents)}</T>
      </View>
      {footer}
    </Pressable>
  );
}

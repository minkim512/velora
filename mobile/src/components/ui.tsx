import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronLeft, Star } from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color, radius, shadow, space, type } from '@/lib/theme';

type TProps = { children: React.ReactNode; v?: keyof typeof type; c?: string; style?: StyleProp<TextStyle>; lines?: number; center?: boolean };

export function T({ children, v = 'body', c = color.text, style, lines, center }: TProps) {
  return (
    <Text numberOfLines={lines} style={[type[v], { color: c }, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function Screen({ children, scroll = true, pad = true, refreshing, onRefresh, bg = color.surface, edges, footer }: {
  children: React.ReactNode; scroll?: boolean; pad?: boolean; refreshing?: boolean; onRefresh?: () => void; bg?: string;
  edges?: ('top' | 'bottom')[]; footer?: React.ReactNode;
}) {
  const inner = pad ? { paddingHorizontal: space.lg, paddingBottom: space.x3, gap: space.xl } : undefined;
  return (
    <SafeAreaView edges={edges ?? ['top']} style={{ flex: 1, backgroundColor: bg }}>
      <View style={styles.webFrame}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={inner}
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.brand} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, inner]}>{children}</View>
        )}
        {footer}
      </View>
    </SafeAreaView>
  );
}

type BtnType = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
const BTN: Record<BtnType, { bg: string; fg: string; border?: string }> = {
  primary: { bg: color.brand, fg: color.onBrand },
  secondary: { bg: color.surface, fg: color.text, border: color.borderStrong },
  ghost: { bg: 'transparent', fg: color.textBrand },
  accent: { bg: color.accent, fg: color.onBrand },
  danger: { bg: color.dangerBg, fg: color.danger },
};

export function Button({ label, onPress, kind = 'primary', size = 'm', disabled, loading, icon, style, full }: {
  label: string; onPress?: () => void; kind?: BtnType; size?: 'l' | 'm' | 's'; disabled?: boolean; loading?: boolean;
  icon?: React.ReactNode; style?: StyleProp<ViewStyle>; full?: boolean;
}) {
  const b = BTN[kind];
  const h = size === 'l' ? 52 : size === 'm' ? 44 : 36;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { height: h, backgroundColor: b.bg, borderColor: b.border ?? 'transparent', borderRadius: size === 's' ? radius.md : radius.lg,
          paddingHorizontal: size === 's' ? 14 : 20, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        full && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={b.fg} /> : (
        <>
          {icon}
          <T v={size === 's' ? 'bodyStrong' : 'button'} c={b.fg}>{label}</T>
        </>
      )}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected ? { backgroundColor: color.inverse, borderColor: color.inverse } : null]}>
      {icon}
      <T v="bodyStrong" c={selected ? color.onBrand : color.text}>{label}</T>
    </Pressable>
  );
}

const TONE = {
  brand: [color.brandSubtle, color.textBrand],
  success: [color.successBg, color.success],
  warning: [color.warningBg, color.warning],
  danger: [color.dangerBg, color.danger],
  neutral: [color.subtle, color.textSecondary],
  accent: [color.accentSubtle, color.accentText],
} as const;

export function Badge({ label, tone = 'brand' }: { label: string; tone?: keyof typeof TONE }) {
  const [bg, fg] = TONE[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <T v="caption" c={fg}>{label}</T>
    </View>
  );
}

export const STATUS: Record<string, [string, keyof typeof TONE]> = {
  PENDING: ['Pending', 'warning'],
  CONFIRMED: ['Confirmed', 'brand'],
  COMPLETED: ['Completed', 'success'],
  CANCELLED: ['Cancelled', 'danger'],
  DECLINED: ['Declined', 'danger'],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = STATUS[status] ?? [status, 'neutral'];
  return <Badge label={label} tone={tone} />;
}

export function Rating({ score, count, small }: { score: number; count?: number; small?: boolean }) {
  return (
    <View style={styles.row4}>
      <Star size={small ? 12 : 14} color={color.star} fill={color.star} />
      <T v={small ? 'caption' : 'bodyStrong'}>{Number(score).toFixed(1)}</T>
      {count !== undefined && <T v={small ? 'caption' : 'body'} c={color.textTertiary}>({count})</T>}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const s = [styles.card, style];
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => [s, pressed && { opacity: 0.9 }]}>{children}</Pressable> : <View style={s}>{children}</View>;
}

export function IconBtn({ children, onPress, style, label }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }, style]}>
      {children}
    </Pressable>
  );
}

export function TopBar({ title, right }: { title?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.topBar}>
      <IconBtn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
        <ChevronLeft size={20} color={color.icon} />
      </IconBtn>
      <T v="title">{title ?? ''}</T>
      <View style={{ width: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.between}>
      <T v="h3">{title}</T>
      {action && <Pressable onPress={onAction}><T v="bodyStrong" c={color.textBrand}>{action}</T></Pressable>}
    </View>
  );
}

export function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: i <= step ? color.brand : color.subtle }} />
      ))}
    </View>
  );
}

export function Avatar({ uri, size = 40 }: { uri?: string; size?: number }) {
  return <Image source={uri} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.subtle }} contentFit="cover" transition={150} />;
}

export function Loading() {
  return <View style={{ paddingVertical: 60, alignItems: 'center' }}><ActivityIndicator color={color.brand} /></View>;
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, gap: 8 }}>
      <T v="title" center>{title}</T>
      {body && <T c={color.textSecondary} center>{body}</T>}
      {action}
    </View>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ backgroundColor: color.dangerBg, borderRadius: radius.md, padding: 14, gap: 8 }}>
      <T c={color.danger}>{message}</T>
      {onRetry && <Pressable onPress={onRetry}><T v="bodyStrong" c={color.danger}>Try again</T></Pressable>}
    </View>
  );
}

export function BottomBar({ children }: { children: React.ReactNode }) {
  return <View style={styles.bottomBar}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: color.subtle }} />;
}

export const styles = StyleSheet.create({
  webFrame: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface },
  row4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: color.border, padding: space.lg, gap: space.md },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.sm },
  bottomBar: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xl, borderTopWidth: 1, borderTopColor: color.border, backgroundColor: color.surface },
  shadowMd: shadow.md,
});

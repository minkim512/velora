import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** On the web build the app is served by the API itself, so calls are same-origin. */
export const API_URL: string =
  Platform.OS === 'web' && typeof window !== 'undefined' && !window.location.hostname.includes('localhost')
    ? ''
    : process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ?? '';

const TOKEN_KEY = 'velora.token';
let token: string | null = null;

export async function loadToken() {
  token = await AsyncStorage.getItem(TOKEN_KEY);
  return token;
}

export async function setToken(t: string | null) {
  token = t;
  if (t) await AsyncStorage.setItem(TOKEN_KEY, t);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Can’t reach Velora. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in again.');
    throw new ApiError(res.status, data.code ?? 'ERROR', data.message ?? 'Something went wrong.');
  }
  return data as T;
}

// ---------- types (mirror backend DTOs) ----------
export type Role = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
export type User = { id: number; name: string; email: string; role: Role; avatarUrl?: string; professionalId?: number };
export type AuthResponse = { token: string; user: User };
export type Service = { id: number; name: string; category: string; durationMin: number; priceCents: number; description?: string };
export type Pro = { id: number; displayName: string; title: string; avatarUrl: string; rating: number; reviewCount: number; serviceIds: number[] };
export type VenueSummary = {
  id: number; name: string; category: string; neighborhood: string; city: string; address: string; coverUrl: string;
  rating: number; reviewCount: number; fromPriceCents: number; mobileService: boolean; offPeakDeals: boolean;
  openNow: boolean; closesAt: string;
};
export type VenueDetail = { venue: VenueSummary; description: string; opensAt: string; services: Service[]; professionals: Pro[] };
export type Slot = { start: string; label: string; available: boolean; deal: boolean; priceCents: number; discountCents: number; professionalId?: number };
export type Availability = { date: string; slots: Slot[] };
export type Ref = { id: number; name: string; imageUrl?: string; extra?: string };
export type Booking = {
  id: number; code: string; status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'DECLINED'; paymentStatus: string;
  start: string; end: string; venue: Ref; service: Ref; professional: Ref; customer: Ref; priceCents: number;
  discountCents: number; totalCents: number; cancellationFeeCents: number; freeCancellationUntil: string;
  canCancel: boolean; canReview: boolean; note?: string; createdAt: string; respondBy?: string;
};
export type ProDashboard = {
  name: string; avatarUrl: string; date: string; earningsTodayCents: number; goalCents: number; appointmentsToday: number;
  pendingCount: number; rating: number; reviewCount: number; requests: Booking[]; upNext: Booking[];
};
export type ProEarnings = {
  availableCents: number; weekTotalCents: number; previousWeekTotalCents: number;
  week: { date: string; label: string; cents: number }[];
  activity: { type: 'EARNING' | 'PAYOUT'; title: string; subtitle: string; amountCents: number; at: string }[];
  nextAutomaticPayout: string;
};
export type Hours = { dayOfWeek: number; start: string; end: string; active: boolean };

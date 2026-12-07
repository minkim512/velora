const KEY = 'velora.admin.token';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export const token = {
  get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  set: (t: string | null) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ } },
};

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const t = token.get();
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.code ?? 'ERROR', data.message ?? (res.status === 401 || res.status === 403 ? 'Please sign in as an admin.' : 'Request failed'));
  return data as T;
}

export type Ref = { id: number; name: string; imageUrl?: string; extra?: string };
export type Booking = {
  id: number; code: string; status: string; paymentStatus: string; start: string; end: string; venue: Ref; service: Ref;
  professional: Ref; customer: Ref; totalCents: number; discountCents: number; cancellationFeeCents: number; createdAt: string;
};
export type Overview = {
  kpis: { label: string; value: string; delta: string; good: boolean }[];
  series: { date: string; bookings: number; revenueCents: number }[];
  categories: { name: string; percent: number }[];
  recent: Booking[];
};
export type Page<T> = { items: T[]; total: number; page: number; size: number };
export type Provider = {
  id: number; name: string; business: string; category: string; city: string; avatarUrl: string; status: string;
  docId: boolean; docLicense: boolean; docInsurance: boolean; appliedAt: string; rating: number; reviewCount: number;
};

const ZONE = 'America/New_York';
const f = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fd = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, month: 'short', day: 'numeric' });
export const when = (iso: string) => f.format(new Date(iso));
export const date = (iso: string) => fd.format(new Date(iso));
export const money = (c: number) => '$' + (c / 100).toLocaleString('en-US', { maximumFractionDigits: 0 });

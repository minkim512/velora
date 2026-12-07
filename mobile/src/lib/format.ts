export const ZONE = 'America/New_York';

export const money = (cents: number, opts: { cents?: boolean } = {}) => {
  const v = cents / 100;
  const showCents = opts.cents ?? !Number.isInteger(v);
  return (v < 0 ? '–' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: showCents ? 2 : 0, maximumFractionDigits: showCents ? 2 : 0 });
};

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: ZONE, ...o });
const fDay = fmt({ weekday: 'short', month: 'short', day: 'numeric' });
const fTime = fmt({ hour: 'numeric', minute: '2-digit' });
const fLong = fmt({ weekday: 'long', month: 'short', day: 'numeric' });
const fYmd = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' });

export const day = (iso: string) => fDay.format(new Date(iso));
export const time = (iso: string) => fTime.format(new Date(iso));
export const longDay = (iso: string) => fLong.format(new Date(iso));
export const dayTime = (iso: string) => `${day(iso)} · ${time(iso)}`;

/** yyyy-mm-dd in the marketplace time zone. */
export const ymd = (d: Date) => {
  const p = Object.fromEntries(fYmd.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

export const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}` : `${min} min`);

export const relative = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now();
  const min = Math.round(ms / 60000);
  if (min <= 0) return 'now';
  if (min < 60) return `in ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `in ${h} h`;
  return `in ${Math.round(h / 24)} days`;
};

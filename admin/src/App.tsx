import {
  ArrowDownRight, ArrowUpRight, Bell, Calendar, Check, ChevronLeft, ChevronRight, Download, Info, LayoutGrid, LogOut,
  Scissors, Search, Settings2, Star, Users, Wallet, X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, Booking, date, money, Overview, Page, Provider, token, when } from './api';

type View = 'overview' | 'bookings' | 'providers';
const STATUS: Record<string, [string, string]> = {
  PENDING: ['Pending', 'warning'], CONFIRMED: ['Confirmed', 'brand'], COMPLETED: ['Completed', 'success'],
  CANCELLED: ['Cancelled', 'danger'], DECLINED: ['Declined', 'danger'], ACTIVE: ['Active', 'success'], REJECTED: ['Rejected', 'danger'],
  SUSPENDED: ['Suspended', 'neutral'],
};
const Badge = ({ s }: { s: string }) => { const [l, t] = STATUS[s] ?? [s, 'neutral']; return <span className={`badge ${t}`}>{l}</span>; };

export default function App() {
  const [authed, setAuthed] = useState(!!token.get());
  const [view, setView] = useState<View>(() => (location.hash.slice(1) as View) || 'overview');
  useEffect(() => { location.hash = view; }, [view]);
  useEffect(() => { const h = () => setView((location.hash.slice(1) as View) || 'overview'); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  if (!authed) return <Login onDone={() => setAuthed(true)} />;
  const logout = () => { token.set(null); setAuthed(false); };
  const nav: [View, string, typeof LayoutGrid][] = [['overview', 'Overview', LayoutGrid], ['bookings', 'Bookings', Calendar], ['providers', 'Providers', Scissors]];
  const soon: [string, typeof LayoutGrid][] = [['Customers', Users], ['Payouts', Wallet], ['Reviews', Star], ['Settings', Settings2]];
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo"><span className="mark">V</span><b>Velora</b><span className="badge neutral">Admin</span></div>
        <div className="overline">MENU</div>
        {nav.map(([k, l, I]) => (
          <button key={k} className={`nav ${view === k ? 'active' : ''}`} onClick={() => setView(k)}><I size={20} />{l}</button>
        ))}
        {soon.map(([l, I]) => <button key={l} className="nav muted" title="Not part of this demo"><I size={20} />{l}</button>)}
        <div style={{ flex: 1 }} />
        <div className="user">
          <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=70&auto=format&fit=crop" alt="" />
          <div><b>Minseok Kim</b><small>Operations</small></div>
          <button className="icon" onClick={logout} title="Sign out"><LogOut size={18} /></button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div className="search"><Search size={18} /><span>Search bookings, providers, customers…</span></div>
          <div style={{ flex: 1 }} />
          <div className="range"><Calendar size={16} />Last 30 days</div>
          <button className="icon round"><Bell size={20} /></button>
        </header>
        <div className="body">
          {view === 'overview' && <OverviewPage go={setView} />}
          {view === 'bookings' && <BookingsPage />}
          {view === 'providers' && <ProvidersPage />}
        </div>
      </main>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('admin@velora.app');
  const [password, setPassword] = useState('velora123');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ token: string; user: { role: string } }>('/api/auth/login', 'POST', { email, password });
      if (r.user.role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', 'This account is not an admin.');
      token.set(r.token);
      onDone();
    } catch (x) { setErr(x instanceof ApiError ? x.message : 'Sign in failed'); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div className="logo"><span className="mark">V</span><b>Velora</b><span className="badge neutral">Admin</span></div>
        <h1>Sign in to the console</h1>
        <p className="muted">Demo credentials are pre-filled.</p>
        <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <div className="note danger">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted small">Customer & pro apps: <a href="/">open the Velora app</a></p>
      </form>
    </div>
  );
}

function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    api<T>(path).then((d) => { setData(d); setError(null); }).catch((e) => {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) { token.set(null); location.reload(); }
      setError(e.message);
    });
  }, [path]);
  useEffect(load, [load]);
  return { data, error, reload: load };
}

function Head({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return <div className="head"><div><h1>{title}</h1><p className="muted">{sub}</p></div><div className="row">{children}</div></div>;
}

function Person({ r, sub }: { r: { name: string; imageUrl?: string }; sub?: string }) {
  return <div className="person"><img src={r.imageUrl} alt="" /><div><b>{r.name}</b>{sub && <small>{sub}</small>}</div></div>;
}

function BookingTable({ rows }: { rows: Booking[] }) {
  return (
    <table>
      <thead><tr><th>Booking</th><th>Customer</th><th>Provider</th><th>Service</th><th>When</th><th className="r">Amount</th><th>Status</th></tr></thead>
      <tbody>
        {rows.map((b) => (
          <tr key={b.id}>
            <td className="mono">{b.code}</td>
            <td><Person r={b.customer} /></td>
            <td><Person r={b.professional} sub={b.venue.name} /></td>
            <td className="muted">{b.service.name}</td>
            <td className="muted">{when(b.start)}</td>
            <td className="r strong">{money(b.totalCents)}</td>
            <td><Badge s={b.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function exportCsv(rows: Booking[]) {
  const head = 'code,customer,provider,venue,service,start,amount,status';
  const lines = rows.map((b) => [b.code, b.customer.name, b.professional.name, b.venue.name, b.service.name, b.start, (b.totalCents / 100).toFixed(2), b.status]
    .map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','));
  const url = URL.createObjectURL(new Blob([[head, ...lines].join('\n')], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'velora-bookings.csv' });
  a.click();
  URL.revokeObjectURL(url);
}

function OverviewPage({ go }: { go: (v: View) => void }) {
  const { data, error, reload } = useLoad<Overview>('/api/admin/overview');
  const [hover, setHover] = useState<number | null>(null);
  if (error) return <div className="note danger">{error} <button className="link" onClick={reload}>Retry</button></div>;
  if (!data) return <div className="loading">Loading overview…</div>;
  const max = Math.max(...data.series.map((d) => d.bookings), 1);
  const h = hover ?? data.series.length - 1;
  const point = data.series[h];
  return (
    <>
      <Head title="Overview" sub="Marketplace performance across all venues · last 30 days">
        <button className="btn secondary" onClick={() => exportCsv(data.recent)}><Download size={16} />Export CSV</button>
      </Head>
      <div className="kpis">
        {data.kpis.map((k) => (
          <div className="card kpi" key={k.label}>
            <span className="muted">{k.label}</span>
            <b className="num">{k.value}</b>
            <span className={`delta ${k.good ? 'good' : 'bad'}`}>{/^[-–]/.test(k.delta) ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}{k.delta}<em>vs previous 30 days</em></span>
          </div>
        ))}
      </div>
      <div className="grid2">
        <div className="card">
          <div className="between"><h3>Bookings · last 30 days</h3><span className="chip on">Daily</span></div>
          <div className="bars" onMouseLeave={() => setHover(null)}>
            {data.series.map((d, i) => (
              <div key={d.date} className={`bar ${i === h ? 'on' : ''}`} style={{ height: `${(d.bookings / max) * 100}%` }} onMouseEnter={() => setHover(i)} title={`${date(d.date + 'T12:00:00Z')}: ${d.bookings}`} />
            ))}
          </div>
          <div className="between muted small"><span>{date(data.series[0].date + 'T12:00:00Z')}</span><span>{date(data.series[data.series.length - 1].date + 'T12:00:00Z')}</span></div>
          <div className="legend"><i />{date(point.date + 'T12:00:00Z')}: <b>{point.bookings} bookings</b> · {money(point.revenueCents)}</div>
        </div>
        <div className="card">
          <h3>Top categories</h3>
          {data.categories.map((c) => (
            <div key={c.name} className="cat">
              <div className="between"><span>{c.name}</span><b>{c.percent}%</b></div>
              <div className="track"><div style={{ width: `${(c.percent / Math.max(...data.categories.map((x) => x.percent))) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="between"><h3>Recent bookings</h3><button className="link" onClick={() => go('bookings')}>View all</button></div>
        <BookingTable rows={data.recent} />
      </div>
    </>
  );
}

function BookingsPage() {
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  useEffect(() => { const t = setTimeout(() => { setQuery(q); setPage(0); }, 300); return () => clearTimeout(t); }, [q]);
  const counts = useLoad<Record<string, number>>('/api/admin/bookings/counts');
  const path = `/api/admin/bookings?${new URLSearchParams({ status, page: String(page), size: '10', ...(query ? { q: query } : {}) })}`;
  const { data, error } = useLoad<Page<Booking>>(path);
  const pages = data ? Math.ceil(data.total / data.size) : 0;
  const tabs = ['ALL', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED', 'DECLINED'];
  return (
    <>
      <Head title="Bookings" sub="All appointments across venues · times in venue local time (New York)">
        <button className="btn secondary" disabled={!data} onClick={() => data && exportCsv(data.items)}><Download size={16} />Export CSV</button>
      </Head>
      <div className="row wrap">
        {tabs.map((t) => (
          <button key={t} className={`chip ${status === t ? 'on' : ''}`} onClick={() => { setStatus(t); setPage(0); }}>
            {t === 'ALL' ? 'All' : STATUS[t][0]}{counts.data ? ` · ${counts.data[t]?.toLocaleString()}` : ''}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <div className="search small"><Search size={16} /><input placeholder="Code, customer, pro, service" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="card">
        {error && <div className="note danger">{error}</div>}
        {!data ? <div className="loading">Loading…</div> : data.items.length === 0 ? <div className="empty">No bookings match these filters.</div> : <BookingTable rows={data.items} />}
        {data && data.total > 0 && (
          <div className="between">
            <span className="muted">Showing {data.page * data.size + 1}–{Math.min(data.total, (data.page + 1) * data.size)} of {data.total.toLocaleString()}</span>
            <div className="row">
              <button className="icon round" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /></button>
              <span className="pageno">{page + 1} / {pages}</span>
              <button className="icon round" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={18} /></button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function ProvidersPage() {
  const [tab, setTab] = useState('PENDING');
  const counts = useLoad<Record<string, number>>('/api/admin/providers/counts');
  const { data, error, reload } = useLoad<Provider[]>(`/api/admin/providers?status=${tab}`);
  const [msg, setMsg] = useState<{ text: string; tone: string } | null>(null);
  const decide = async (p: Provider, approve: boolean) => {
    try {
      await api(`/api/admin/providers/${p.id}/${approve ? 'approve' : 'reject'}`, 'POST');
      setMsg({ text: approve ? `${p.name} is live and can take bookings.` : `${p.name} was rejected.`, tone: 'brand' });
      reload();
      counts.reload();
    } catch (e) { setMsg({ text: e instanceof ApiError ? e.message : 'Failed', tone: 'danger' }); }
  };
  const Doc = ({ ok, l }: { ok: boolean; l: string }) => <span className={`doc ${ok ? 'ok' : 'missing'}`}>{ok ? <Check size={14} /> : <X size={14} />}{l}</span>;
  const tabs: [string, string][] = [['PENDING', 'Pending verification'], ['ACTIVE', 'Active'], ['REJECTED', 'Rejected']];
  const list = useMemo(() => data ?? [], [data]);
  return (
    <>
      <Head title="Providers" sub="Verify new professionals before they can take bookings" />
      <div className="kpis three">
        <div className="card kpi"><span className="muted">Pending verification</span><b className="num">{counts.data?.PENDING ?? '–'}</b><span className="muted small">Oldest waiting {list.length && tab === 'PENDING' ? date(list[list.length - 1].appliedAt) : '—'}</span></div>
        <div className="card kpi"><span className="muted">Active providers</span><b className="num">{counts.data?.ACTIVE ?? '–'}</b><span className="muted small">Taking bookings now</span></div>
        <div className="card kpi"><span className="muted">Rejected</span><b className="num">{counts.data?.REJECTED ?? '–'}</b><span className="muted small">All time</span></div>
      </div>
      <div className="card">
        <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{counts.data ? ` (${counts.data[k]})` : ''}</button>)}</div>
        {msg && <div className={`note ${msg.tone}`}>{msg.text}</div>}
        {error && <div className="note danger">{error}</div>}
        {!data ? <div className="loading">Loading…</div> : list.length === 0 ? <div className="empty">No providers in this list.</div> : (
          <table>
            <thead><tr><th>Provider</th><th>Category</th><th>Location</th><th>Documents</th><th>{tab === 'ACTIVE' ? 'Rating' : 'Applied'}</th><th className="r" /></tr></thead>
            <tbody>
              {list.map((p) => {
                const complete = p.docId && p.docLicense && p.docInsurance;
                return (
                  <tr key={p.id}>
                    <td><Person r={{ name: p.name, imageUrl: p.avatarUrl }} sub={p.business} /></td>
                    <td className="muted">{p.category}</td>
                    <td className="muted">{p.city}</td>
                    <td><div className="row">{<Doc ok={p.docId} l="ID" />}<Doc ok={p.docLicense} l="License" /><Doc ok={p.docInsurance} l="Insurance" /></div></td>
                    <td className="muted">{tab === 'ACTIVE' ? `★ ${Number(p.rating).toFixed(1)} (${p.reviewCount})` : date(p.appliedAt)}</td>
                    <td className="r">
                      {p.status === 'PENDING' ? (
                        <div className="row end">
                          <button className="btn secondary s" onClick={() => decide(p, false)}>Reject</button>
                          {complete ? <button className="btn primary s" onClick={() => decide(p, true)}>Approve</button>
                            : <button className="btn secondary s" title="Missing documents" onClick={() => setMsg({ text: `Asked ${p.name} to upload the missing documents.`, tone: 'brand' })}>Request docs</button>}
                        </div>
                      ) : <Badge s={p.status} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <div className="note warning"><Info size={16} />Providers with a missing document can’t be approved — the API enforces this, not just the UI.</div>
      </div>
    </>
  );
}

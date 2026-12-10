import { ArrowRight, Bell, BellRing, Check, CheckCheck, CircleAlert, ShieldCheck, SlidersHorizontal, UsersRound, type LucideIcon } from 'lucide-react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Spinner } from '../../components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { notificationsApi, type NotificationPage, type WorkspaceNotification } from './notifications-api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function useNotificationInbox(enabled: boolean) {
  const [page, setPage] = useState<NotificationPage>({ notifications: [], unreadCount: 0, nextCursor: null, fetchedAt: new Date().toISOString() });
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const loading = useRef(false);
  const mounted = useRef(true);
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    if (!enabled || loading.current) return;
    loading.current = true;
    const version = ++revision.current;
    try { const value = await notificationsApi.notifications(); if (mounted.current && revision.current === version) { setPage(current => current.notifications.length > 20 && value.notifications.some(row => current.notifications.some(existing => existing.id === row.id)) ? { ...value, notifications: [...value.notifications, ...current.notifications.filter(row => !value.notifications.some(fresh => fresh.id === row.id))], nextCursor: current.nextCursor } : value); setError(''); } }
    catch (cause) { if (mounted.current && revision.current === version) setError(cause instanceof Error ? cause.message : 'Could not load notifications.'); }
    finally { loading.current = false; if (mounted.current) setLoaded(true); }
  }, [enabled]);
  useEffect(() => {
    mounted.current = true;
    if (!enabled) { setPage({ notifications: [], unreadCount: 0, nextCursor: null, fetchedAt: new Date().toISOString() }); setError(''); return; }
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 30000);
    return () => { mounted.current = false; revision.current++; clearInterval(timer); };
  }, [enabled, refresh]);
  async function read(item: WorkspaceNotification) {
    if (loading.current || item.readAt) return;
    loading.current = true; revision.current++;
    try {
      await notificationsApi.readNotification(item.id);
      if (mounted.current) setPage(current => ({ ...current, unreadCount: Math.max(0, current.unreadCount - 1), notifications: current.notifications.map(row => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row) }));
    } catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : 'Could not mark notification as read.'); }
    finally { loading.current = false; }
  }
  async function readAll() {
    if (loading.current) return;
    loading.current = true; revision.current++; setBusy(true);
    try { await notificationsApi.readAllNotifications(page.fetchedAt); if (mounted.current) setPage(current => ({ ...current, unreadCount: 0, notifications: current.notifications.map(row => ({ ...row, readAt: row.readAt || new Date().toISOString() })) })); }
    catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : 'Could not mark notifications as read.'); }
    finally { loading.current = false; if (mounted.current) setBusy(false); void refresh(); }
  }
  async function loadMore() {
    if (!page.nextCursor || loading.current) return;
    loading.current = true; revision.current++; setBusy(true);
    try { const value = await notificationsApi.notifications(page.nextCursor); if (mounted.current) setPage(current => ({ ...value, notifications: [...current.notifications, ...value.notifications.filter(row => !current.notifications.some(existing => existing.id === row.id))] })); }
    catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : 'Could not load more notifications.'); }
    finally { loading.current = false; if (mounted.current) setBusy(false); }
  }
  return { ...page, error, busy, loaded, refresh, read, readAll, loadMore };
}
export type NotificationInbox = ReturnType<typeof useNotificationInbox>;

export function NotificationBell({ inbox, onOpen }: { inbox: NotificationInbox; onOpen: () => void }) {
  return <button className="icon-button notification-bell" onClick={onOpen} aria-label={`Notifications${inbox.unreadCount ? `, ${inbox.unreadCount} unread` : ''}`} title="Notifications"><Bell size={19} />{inbox.unreadCount > 0 && <span className="notification-count">{inbox.unreadCount > 99 ? '99+' : inbox.unreadCount}</span>}</button>;
}

const InstagramIcon: LucideIcon = (({ size = 20 }: { size?: number | string }) => <InstagramMark size={Number(size)} variant="glyph" />) as unknown as LucideIcon;

type Tone = 'info' | 'warning' | 'danger' | 'success' | 'neutral';
const kinds: Record<string, { label: string; icon: LucideIcon; tone: Tone; action: string }> = {
  NEW_LEAD: { label: 'New lead', icon: UsersRound, tone: 'success', action: 'View lead' },
  DELIVERY_FAILED: { label: 'Delivery issue', icon: CircleAlert, tone: 'danger', action: 'Review' },
  AFFILIATE_COMMISSION_EARNED: { label: 'Affiliate commission', icon: Check, tone: 'success', action: 'View referrals' },
  ACCOUNT_ACCESS_CHANGED: { label: 'Account access', icon: ShieldCheck, tone: 'warning', action: 'View billing' },
  CONNECTION_ATTENTION: { label: 'Connection', icon: InstagramIcon, tone: 'warning', action: 'Reconnect' },
  CAMPAIGN_SUMMARY: { label: 'Weekly summary', icon: BellRing, tone: 'info', action: 'View summary' },
};
const kindOf = (type: string) => kinds[type] ?? { label: type.toLowerCase().split('_').map((word, index) => index ? word : word[0]?.toUpperCase() + word.slice(1)).join(' ') || 'Update', icon: Bell, tone: 'neutral' as Tone, action: 'Open' };
const tone: Record<Tone, string> = {
  info: 'bg-[var(--w-tint-blue)] text-[var(--w-ink-blue)]', warning: 'bg-[var(--w-tint-amber)] text-[var(--w-ink-amber)]',
  danger: 'bg-danger-surface text-danger', success: 'bg-success-surface text-success', neutral: 'bg-raised text-muted'
};

const zone = 'Africa/Kigali';
const dayKey = (value: string | number | Date) => new Date(value).toLocaleDateString('en-CA', { timeZone: zone });
const clock = (value: string) => new Date(value).toLocaleTimeString('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' });
const dayLabel = (key: string, sample: string) => {
  if (key === dayKey(Date.now())) return 'Today';
  if (key === dayKey(Date.now() - 86400000)) return 'Yesterday';
  return new Date(sample).toLocaleDateString('en-GB', { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' });
};

function NotificationRow({ item, busy, onRead, onOpen }: { item: WorkspaceNotification; busy: boolean; onRead: () => void; onOpen: () => void }) {
  const kind = kindOf(item.type);
  const Icon = kind.icon;
  const unread = !item.readAt;
  return <li className={`relative flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:p-5 motion-reduce:transition-none ${unread ? 'bg-surface' : 'bg-raised/40'}`}>
    {unread && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-accent" />}
    <div className="flex min-w-0 flex-1 items-start gap-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${unread ? tone[kind.tone] : 'bg-raised text-muted'}`}><Icon size={20} aria-hidden="true" /></span>
      <div className="grid min-w-0 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={unread ? kind.tone : 'neutral'}>{kind.label}</Badge>
          {unread && <Badge variant="solid">New</Badge>}
          <time dateTime={item.createdAt} className="text-xs font-semibold text-muted">{clock(item.createdAt)} CAT</time>
        </div>
        <strong className={`text-base leading-snug tracking-tight ${unread ? 'text-foreground' : 'font-semibold text-muted'}`}>{item.title}</strong>
        <p className="m-0 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">{item.body}</p>
      </div>
    </div>
    <div className="flex shrink-0 flex-wrap gap-2 pl-15 sm:pl-0">
      <Button size="sm" variant={unread ? 'primary' : 'secondary'} onClick={onOpen}>{kind.action}<ArrowRight className="size-4" aria-hidden="true" /></Button>
      {unread && <Button size="sm" variant="ghost" disabled={busy} onClick={onRead} aria-label={`Mark ${item.title} as read`}><Check className="size-4" aria-hidden="true" />Mark read</Button>}
    </div>
  </li>;
}

export function Notifications({ inbox, onOpen, onProfile }: { inbox: NotificationInbox; onOpen: (href: string) => void; onProfile: () => void }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const rows = useMemo(() => filter === 'unread' ? inbox.notifications.filter(item => !item.readAt) : inbox.notifications, [inbox.notifications, filter]);
  const groups = useMemo(() => {
    const map = new Map<string, WorkspaceNotification[]>();
    rows.forEach(item => { const key = dayKey(item.createdAt); map.set(key, [...(map.get(key) ?? []), item]); });
    return [...map.entries()].map(([key, list]) => ({ key, label: dayLabel(key, list[0].createdAt), list }));
  }, [rows]);
  const loading = !inbox.loaded && !inbox.error;
  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> WORKSPACE UPDATES</div><h1>Your notifications<span className="heading-dot">.</span></h1>
        <p>{inbox.unreadCount ? `${inbox.unreadCount} unread ${inbox.unreadCount === 1 ? 'update' : 'updates'} from your workspace.` : 'You’re all caught up. New updates will appear here.'}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onProfile}><SlidersHorizontal className="size-4" aria-hidden="true" />Preferences</Button>
        <Button disabled={inbox.busy || !inbox.unreadCount} onClick={() => void inbox.readAll()}>{inbox.busy ? <Spinner className="size-4" /> : <CheckCheck className="size-4" aria-hidden="true" />}Mark all as read</Button>
      </div>
    </div>
    {inbox.error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-surface px-4 py-3 text-sm font-semibold text-danger" role="alert">{inbox.error}<Button size="sm" variant="danger" onClick={() => void inbox.refresh()}>Try again</Button></div>}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-label="Notification inbox" aria-busy={loading || inbox.busy} className="grid min-w-0 gap-4">
        <Tabs value={filter} onValueChange={value => setFilter(value as 'all' | 'unread')}>
          <TabsList aria-label="Filter notifications">
            <TabsTrigger value="all">All <span className="text-xs opacity-70">{inbox.notifications.length}</span></TabsTrigger>
            <TabsTrigger value="unread">Unread <span className="text-xs opacity-70">{inbox.unreadCount}</span></TabsTrigger>
          </TabsList>
        </Tabs>
        {loading ? <PageLoading layout="list" label="Loading notifications" />
          : groups.length ? groups.map(group => <div key={group.key} className="grid gap-2">
            <h2 className="m-0 px-1 text-xs font-bold uppercase tracking-widest text-muted">{group.label}</h2>
            <Card className="overflow-hidden"><ul className="m-0 grid list-none divide-y divide-border p-0">
              {group.list.map(item => <NotificationRow key={item.id} item={item} busy={inbox.busy} onRead={() => void inbox.read(item)} onOpen={() => { void inbox.read(item); onOpen(item.href); }} />)}
            </ul></Card>
          </div>)
            : <Card className="grid justify-items-center gap-3 px-6 py-14 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-raised text-muted"><Bell size={24} aria-hidden="true" /></span>
              <strong className="text-lg">{filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</strong>
              <p className="m-0 max-w-sm text-sm text-muted">{filter === 'unread' ? 'Everything has been read. Switch to All to review earlier updates.' : 'Connection alerts, leads, qualifications and campaign summaries will appear here.'}</p>
            </Card>}
        {inbox.nextCursor && <div className="flex justify-center"><Button variant="secondary" disabled={inbox.busy} onClick={() => void inbox.loadMore()}>{inbox.busy && <Spinner className="size-4" />}Load older notifications</Button></div>}
      </section>
      <aside className="grid gap-4 xl:sticky xl:top-24">
        <Card className="grid gap-4 p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="m-0 text-base font-bold tracking-tight">Inbox summary</h2>{inbox.busy && <Spinner className="size-4 text-muted" label="Updating" />}</div>
          <dl className="m-0 grid grid-cols-2 gap-3">
            <div className="grid gap-1 rounded-xl border border-border bg-raised p-3"><dt className="text-xs font-semibold text-muted">Unread</dt><dd className="m-0 text-2xl font-bold">{inbox.unreadCount}</dd></div>
            <div className="grid gap-1 rounded-xl border border-border bg-raised p-3"><dt className="text-xs font-semibold text-muted">Loaded</dt><dd className="m-0 text-2xl font-bold">{inbox.notifications.length}</dd></div>
          </dl>
        </Card>
        <Card className="grid gap-3 p-5">
          <span className="grid size-10 place-items-center rounded-xl bg-raised text-foreground"><SlidersHorizontal size={18} aria-hidden="true" /></span>
          <h2 className="m-0 text-base font-bold tracking-tight">Notification preferences</h2>
          <p className="m-0 text-sm leading-relaxed text-muted">Choose which updates reach your inbox in your profile settings.</p>
          <Button variant="secondary" onClick={onProfile}>Open preferences<ArrowRight className="size-4" aria-hidden="true" /></Button>
        </Card>
      </aside>
    </div>
  </>;
}

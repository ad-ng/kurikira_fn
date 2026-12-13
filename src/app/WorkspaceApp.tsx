import { useCallback, useEffect, useRef, useState } from 'react';
import { PageLoading } from '../components/feedback/PageLoading';
import { ArrowDownRight, ArrowRight, CircleAlert } from 'lucide-react';
import { activityApi, type Comment } from '../features/activity/activity-api';
import { ActivityView } from '../features/activity/ActivityView';
import { AnalyticsView } from '../features/analytics/AnalyticsView';
import { authApi, type User } from '../features/auth/auth-api';
import { Login } from '../features/auth/Login';
import { AuthSplash } from '../features/auth/AuthSplash';
import { AdminAffiliates, Affiliates } from '../features/affiliates/Affiliates';
import { AdminBilling } from '../features/billing/AdminBilling';
import { Billing, BillingBanner } from '../features/billing/Billing';
import { billingApi, type BillingSummary } from '../features/billing/billing-api';
import { campaignsApi, type Campaign } from '../features/campaigns/campaigns-api';
import { CampaignsView } from '../features/campaigns/CampaignsView';
import { instagramApi, type Account } from '../features/instagram/instagram-api';
import { LeadManagement } from '../features/leads/LeadManagement';
import { Notifications, useNotificationInbox } from '../features/notifications/Notifications';
import '../features/notifications/notifications.css';
import { overviewApi, type Overview } from '../features/overview/overview-api';
import { OverviewView } from '../features/overview/OverviewView';
import { Profile } from '../features/profile/Profile';
import { UserManagement } from '../features/users/UserManagement';
import { ApiError, invalidateWorkspaceReads } from '../shared/http';
import { readWorkspaceRoute, workspaceUrl, type View, type WorkspaceRoute } from './workspace-route';
import { SiteProviders } from '../components/theme/ThemeProvider';
import { TooltipProvider } from '../components/ui/tooltip';
import { AppSidebar, MobileSidebar, useSidebarCollapsed } from './shell/AppSidebar';
import { AppTopbar } from './shell/AppTopbar';
import { Breadcrumbs, type Crumb } from './shell/Breadcrumbs';
import { CommandPalette, useCommandShortcut } from './shell/CommandPalette';
import { VIEW_TITLES } from './shell/nav-config';

export default function WorkspaceApp() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const inbox = useNotificationInbox(authenticated === true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useSidebarCollapsed();
  const [paletteOpen, setPaletteOpen] = useState(false);
  useCommandShortcut(useCallback(() => setPaletteOpen(open => !open), []));
  useEffect(() => { if (!authenticated) setMobileMenuOpen(false); }, [authenticated]);
  const [connectionNotice, setConnectionNotice] = useState('');
  const [route, setRoute] = useState<WorkspaceRoute>(readWorkspaceRoute);
  const view = route.view;
  const navigate = useCallback((next: WorkspaceRoute, replace = false) => {
    const previous = readWorkspaceRoute();
    if (next.view !== previous.view || next.campaignId !== previous.campaignId) window.scrollTo(0, 0);
    window.history[replace ? 'replaceState' : 'pushState']({}, '', workspaceUrl(next));
    setRoute(next);
  }, []);
  const setView = (next: View) => navigate({ view: next });
  useEffect(() => {
    const onPopState = () => setRoute(readWorkspaceRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [usersRefreshKey, setUsersRefreshKey] = useState(0);
  const [billing, setBilling] = useState<BillingSummary | null>(null);
  const [billingRefreshKey, setBillingRefreshKey] = useState(0);
  const refreshBilling = useCallback(() => setBillingRefreshKey(key => key + 1), []);
  const viewingBilling = view === 'billing';
  useEffect(() => {
    if (!authenticated || !user?.id) {
      setBilling(null);
      return;
    }
    let pending: AbortController | undefined;
    const loadBilling = async () => {
      if (document.visibilityState !== 'visible' || pending) return;
      const controller = new AbortController();
      pending = controller;
      try {
        const result = await billingApi.summary(controller.signal);
        if (!controller.signal.aborted) setBilling(result);
      } catch {
        // Keep the last successful summary until the next refresh.
      } finally {
        pending = undefined;
      }
    };
    void loadBilling();
    const timer = setInterval(loadBilling, 15000);
    window.addEventListener('focus', loadBilling);
    document.addEventListener('visibilitychange', loadBilling);
    return () => {
      pending?.abort();
      clearInterval(timer);
      window.removeEventListener('focus', loadBilling);
      document.removeEventListener('visibilitychange', loadBilling);
    };
  }, [authenticated, user?.id, billingRefreshKey, viewingBilling]);
  const refreshSession = useCallback(async () => {
    const session = await authApi.session();
    setUser(session.user); setAuthenticated(session.authenticated);
  }, []);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [needsAccountId, setNeedsAccountId] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeRefresh = useRef<Promise<void> | null>(null);
  const sessionGeneration = useRef(0);
  const refresh = useCallback((scope: 'all' | 'campaigns' | 'activity' | 'overview' = 'all') => {
    if (activeRefresh.current) return activeRefresh.current;
    const generation = sessionGeneration.current;
    setLoading(true); setError('');
    const current = async <T,>(read: Promise<T>, write: (value: T) => void) => {
      const value = await read;
      if (sessionGeneration.current === generation) write(value);
    };
    const task = Promise.all([
      ...(scope === 'all' || scope === 'overview' ? [current(overviewApi.overview(), setOverview)] : []),
      ...(scope === 'all' || scope === 'campaigns' ? [
        current(instagramApi.accounts(), setAccounts), current(campaignsApi.campaigns(), setCampaigns),
        current(instagramApi.pendingInstagram(), ({ needsAccountId: pending }) => setNeedsAccountId(pending))
      ] : []),
      ...(scope === 'all' || scope === 'activity' || scope === 'overview' ? [current(activityApi.comments(), setComments)] : []),
    ]).then(() => { }).catch(cause => {
      if (sessionGeneration.current !== generation) return;
      if (cause instanceof ApiError && cause.status === 401) { setAuthenticated(false); return; }
      setError(cause instanceof Error ? cause.message : 'Unable to load workspace data.');
    }).finally(() => {
      if (activeRefresh.current === task) activeRefresh.current = null;
      if (sessionGeneration.current === generation) setLoading(false);
    });
    activeRefresh.current = task;
    return task;
  }, []);

  const refreshCampaigns = useCallback(async () => {
    await activeRefresh.current;
    await refresh('campaigns');
  }, [refresh]);

  useEffect(() => { authApi.session().then(({ authenticated: value, user: current }) => { setUser(current); setAuthenticated(value); }).catch(() => { setAuthenticated(false); setError('Backend unavailable. Check that the NestJS server is running.'); }); }, []);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const outcome = query.get('instagram');
    if (!outcome) return;
    navigate({ view: 'campaigns' }, true);
    const messages: Record<string, string> = {
      connected: 'Instagram connected. Choose a post to create your campaign.',
      replaced: 'Instagram account replaced. The previous account was disconnected and its campaigns were paused.',
      needs_account: 'Meta granted access. Enter your Instagram account ID below to finish connecting it.',
      denied: 'Meta cancelled or denied the Instagram connection. Please check the Meta login permissions and try again.',
    };
    const reasons: Record<string, string> = {
      missing_response: 'Meta returned without an authorization code or state.',
      state_mismatch: 'The Meta login state expired or did not match. Start the connection again.',
      token_exchange: 'Meta rejected the authorization code exchange.',
      account_discovery: 'Meta granted access, but did not return a discoverable Instagram professional account.',
      subscription: 'The account was granted, but Meta rejected the comment webhook subscription.',
      account_claimed: 'That Instagram account belongs to another Kurikira workspace.',
      replacement_selection: 'Start the replacement again and share exactly one different Instagram account in Meta.',
      replacement_changed: 'The original connection changed. Start the replacement again from Instagram connections.',
    };
    const detail = query.get('detail') ?? '';
    const reason = Object.hasOwn(reasons, detail) ? reasons[detail] : 'Check the backend logs for the reason.';
    setConnectionNotice(Object.hasOwn(messages, outcome) ? messages[outcome] : `Instagram connection failed: ${reason}`);
  }, [navigate]);
  useEffect(() => {
    if (!authenticated) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('ref') || url.searchParams.has('signup')) {
      url.searchParams.delete('ref');
      url.searchParams.delete('signup');
      window.history.replaceState({}, '', url);
    }
    void refresh();
  }, [authenticated, refresh]);
  useEffect(() => {
    if (!authenticated) return;
    const updateVisibleView = () => {
      if (document.visibilityState !== 'visible') return;
      if (view === 'campaigns' || view === 'overview' || view === 'activity') void refresh(view);
      if (view === 'analytics' || view === 'leads') setUsersRefreshKey(key => key + 1);
    };
    const timer = setInterval(updateVisibleView, 30000);
    return () => clearInterval(timer);
  }, [authenticated, refresh, view]);

  async function logout() { sessionGeneration.current++; activeRefresh.current = null; invalidateWorkspaceReads(); try { await authApi.logout(); } finally { setAuthenticated(false); setUser(null); setBilling(null); setOverview(null); setAccounts([]); setNeedsAccountId(false); setCampaigns([]); setComments([]); } }

  if (authenticated === null) return <AuthSplash />;
  if (!authenticated) return <Login onLogin={() => { setError(''); void authApi.session().then(({ user: current }) => setUser(current)); setAuthenticated(true); }} />;

  const crumbs: Crumb[] = [{ label: 'Workspace', onSelect: () => setView('overview') }];
  const campaignName = campaigns.find(item => item.id === route.campaignId)?.keyword;
  if (view === 'overview') crumbs.push({ label: VIEW_TITLES.overview });
  else {
    const detail = view === 'campaigns' && route.creating ? 'New campaign' : campaignName && (view === 'campaigns' || view === 'analytics' || view === 'leads') ? campaignName : view === 'leads' && route.leadId ? 'Lead details' : '';
    crumbs.push({ label: VIEW_TITLES[view], onSelect: detail ? () => setView(view) : undefined });
    if (detail) crumbs.push({ label: detail });
  }
  const openNotification = (href: string) => {
    if (!href.startsWith('/app?')) return;
    const target = new URL(href, window.location.origin);
    const nextView = target.searchParams.get('view');
    if (!['overview', 'campaigns', 'activity', 'analytics', 'leads', 'profile', 'billing', 'affiliates'].includes(nextView || '')) return;
    navigate({ view: nextView as View, leadId: target.searchParams.get('lead') || undefined, campaignId: target.searchParams.get('campaign') || undefined });
  };
  const refreshCurrent = () => {
    refreshBilling();
    if (view === 'notifications') { void inbox.refresh(); return; }
    if (['users', 'analytics', 'leads', 'billing', 'admin-billing', 'affiliates', 'admin-affiliates'].includes(view)) setUsersRefreshKey(key => key + 1); else void refresh();
  };

  return <SiteProviders><TooltipProvider delayDuration={150}><div className="ws flex min-h-dvh bg-background text-foreground">
    <AppSidebar view={view} user={user} billing={billing} collapsed={sidebarCollapsed} onView={setView} onLogout={() => void logout()} />
    <MobileSidebar open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} view={view} user={user} billing={billing} onView={setView} onLogout={() => void logout()} />
    <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} user={user} campaigns={campaigns} onView={setView} onNavigate={navigate} onLogout={() => void logout()} onToggleSidebar={() => setSidebarCollapsed(value => !value)} onRefresh={refreshCurrent} />
    <div className="flex min-w-0 flex-1 flex-col">
      <AppTopbar user={user} inbox={inbox} sidebarCollapsed={sidebarCollapsed} onMenu={() => setMobileMenuOpen(true)} onToggleSidebar={() => setSidebarCollapsed(value => !value)} onSearch={() => setPaletteOpen(true)} onView={setView} onOpenNotification={openNotification} onLogout={() => void logout()} />
      <main className="main-content"><Breadcrumbs crumbs={crumbs} />{!['billing', 'admin-billing', 'affiliates', 'admin-affiliates'].includes(view) && <BillingBanner data={billing} onOpen={() => setView('billing')} />}{connectionNotice && <div className={connectionNotice.startsWith('Instagram connected') || connectionNotice.startsWith('Instagram account replaced') || connectionNotice.startsWith('Meta granted') ? 'form-success' : 'global-error'}><CircleAlert size={18} />{connectionNotice}<button className="subtle-button" onClick={() => setConnectionNotice('')}>Dismiss</button></div>}{error && <div className="global-error"><CircleAlert size={18} />{error}<button onClick={() => void refresh()}>Try again</button></div>}{view === 'billing' ? user && <Billing key={user.id} userId={user.id} refreshKey={usersRefreshKey} summary={billing} onAccessRefresh={refreshBilling} />
        : view === 'admin-billing' ? user?.role === 'ADMIN' ? <AdminBilling refreshKey={usersRefreshKey} onAccessRefresh={refreshBilling} /> : <section className="panel billing-panel"><strong>Administrator access required</strong></section>
          : view === 'affiliates' ? user && <Affiliates key={user.id} refreshKey={usersRefreshKey} />
          : view === 'admin-affiliates' ? user?.role === 'ADMIN' ? <AdminAffiliates refreshKey={usersRefreshKey} /> : <section className="panel billing-panel"><strong>Administrator access required</strong></section>
          : view === 'profile' ? <Profile /> : view === 'notifications' ? <Notifications inbox={inbox} onProfile={() => setView('profile')} onOpen={openNotification} /> : view === 'analytics' ? <AnalyticsView campaigns={campaigns} campaignId={route.campaignId} refreshKey={usersRefreshKey} onCampaignChange={(id) => navigate({ view: 'analytics', campaignId: id || undefined })} onOpenCampaign={(id) => navigate({ view: 'campaigns', campaignId: id })} onLeads={(id) => navigate({ view: 'leads', campaignId: id })} /> : view === 'leads' ? <LeadManagement campaigns={campaigns} campaignId={route.campaignId} leadId={route.leadId} refreshKey={usersRefreshKey} onCampaignChange={(id) => navigate({ view: 'leads', campaignId: id || undefined })} onOpen={(id) => navigate({ view: 'leads', campaignId: route.campaignId, leadId: id })} onClose={() => navigate({ view: 'leads', campaignId: route.campaignId })} /> : view === 'users' ? user?.role === 'ADMIN' ? <UserManagement currentUser={user} onSessionChanged={refreshSession} refreshKey={usersRefreshKey} /> : <div className="panel empty-state"><strong>Administrator access required</strong><p>User management is available to administrators.</p><button className="subtle-button" onClick={() => setView('overview')}>Back to overview <ArrowRight size={16} /></button></div> : !overview ? <PageLoading layout={view === 'overview' ? 'overview' : view === 'campaigns' ? 'list' : 'table'} label="Loading your workspace" /> : view === 'overview' ? <OverviewView overview={overview} campaigns={campaigns} comments={comments} onView={setView} /> : view === 'campaigns' ? <CampaignsView campaigns={campaigns} accounts={accounts} needsAccountId={needsAccountId} onSaved={refreshCampaigns} billingRestricted={Boolean(billing?.subscription.suspended || (billing?.enforcementEnabled && !billing.subscription.allowed))} route={route} onNavigate={navigate} /> : <ActivityView comments={comments} />}</main><footer className="flex justify-between gap-4 border-t border-border px-4 py-4 text-xs text-muted sm:px-6 lg:px-10"><span className="truncate">{user?.email || 'kurikira'} | NGOGA Digitals</span><span className="hidden items-center gap-1 sm:flex">Made to turn interest into conversation <ArrowDownRight size={14} /></span></footer></div></div></TooltipProvider></SiteProviders>;
}

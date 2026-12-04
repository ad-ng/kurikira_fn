import { useEffect, useRef } from 'react';
import { Activity, BarChart3, Bell, CircleCheck, LayoutDashboard, LogOut, Menu, MessageCircle, RefreshCw, Settings2, UserRound, Users, UsersRound, X } from 'lucide-react';
import type { User } from '../features/auth/auth-api';
import { NotificationBell, type NotificationInbox } from '../features/notifications/Notifications';
import { Brand } from '../shared/Brand';
import type { View } from './workspace-route';

export function Sidebar({ view, onView, onLogout, user, mobile = false, onClose }: { view: View; onView: (view: View) => void; onLogout: () => void; user: User | null; mobile?: boolean; onClose?: () => void }) {
  const links = [
    { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
    { id: 'campaigns' as const, label: 'Campaigns', icon: Settings2 },
    { id: 'activity' as const, label: 'Activity', icon: Activity },
    { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
    { id: 'leads' as const, label: 'Leads', icon: UsersRound },
    { id: 'notifications' as const, label: 'Notifications', icon: Bell },
    { id: 'billing' as const, label: 'Billing', icon: CircleCheck },
    { id: 'profile' as const, label: 'Profile', icon: UserRound },
    ...(user?.role === 'ADMIN' ? [{ id: 'users' as const, label: 'Users & clients', icon: Users }, { id: 'admin-billing' as const, label: 'Billing management', icon: Settings2 }] : [])
  ];
  return <aside className={`sidebar${mobile ? ' sidebar-mobile' : ''}`}>
    <div className="sidebar-top">{mobile ? <div className="mobile-navigation-heading"><Brand /><button type="button" className="mobile-menu-close" aria-label="Close navigation" onClick={onClose} autoFocus><X size={22} /></button></div> : <Brand />}<p className="sidebar-group-label">WORKSPACE</p><nav aria-label="Main navigation">{links.map(({ id, label, icon: Icon }) => <button key={id} aria-label={label} aria-current={view === id ? 'page' : undefined} className={`nav-link ${view === id ? 'active' : ''}`} onClick={() => onView(id)}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{view === id && <span className="nav-active-dot" />}</button>)}</nav></div>
    <div className="sidebar-bottom"><div className="sidebar-help"><div className="help-icon"><MessageCircle size={17} /></div><strong>Keep conversations moving.</strong><p>Turn every comment into a meaningful first message.</p></div><div className="sidebar-account"><div className="account-avatar">{user?.email?.[0]?.toUpperCase() || 'U'}</div><div><strong>{user?.email || 'Your workspace'}</strong><span>{user?.role === 'ADMIN' ? 'Administrator' : 'Client account'}</span></div><button aria-label="Sign out" title="Sign out" onClick={onLogout}><LogOut size={18} />{mobile && <span>Sign out</span>}</button></div></div>
  </aside>;
}

export function MobileNavigation({ open, onClose, view, onView, onLogout, user }: { open: boolean; onClose: () => void; view: View; onView: (view: View) => void; onLogout: () => void; user: User | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!open) { if (element.open) element.close(); return; }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!element.open) element.showModal();
    return () => { document.body.style.overflow = overflow; if (element.open) element.close(); };
  }, [open]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const resize = () => { if (desktop.matches) onClose(); };
    desktop.addEventListener('change', resize);
    return () => desktop.removeEventListener('change', resize);
  }, [onClose]);
  return <dialog ref={dialog} id="mobile-workspace-navigation" className="mobile-navigation" aria-label="Workspace navigation" onCancel={event => { event.preventDefault(); onClose(); }} onClose={onClose} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
  }}><Sidebar mobile view={view} user={user} onClose={onClose} onView={next => { onView(next); onClose(); }} onLogout={() => { onClose(); onLogout(); }} /></dialog>;
}

export function Topbar({ view, onRefresh, refreshing, inbox, onNotifications, onProfile, user, menuOpen, onMenu }: { menuOpen: boolean; onMenu: () => void; view: View; onRefresh: () => void; refreshing: boolean; inbox: NotificationInbox; onNotifications: () => void; onProfile: () => void; user: User | null }) {
  const titles = { overview: 'Overview', campaigns: 'Campaigns', activity: 'Activity', users: 'Users & clients', analytics: 'Analytics', leads: 'Leads', profile: 'Your profile', notifications: 'Notifications', billing: 'Billing', 'admin-billing': 'Billing management' };
  return <header className="topbar"><div className="topbar-location"><button type="button" className="mobile-menu-trigger" onClick={onMenu} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="mobile-workspace-navigation"><Menu size={22} /><span>Menu</span></button><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{titles[view]}</strong></div></div><div className="topbar-actions"><div className="live-pill"><span /> LIVE WORKSPACE</div><button className="icon-button refresh-top" onClick={onRefresh} aria-label="Refresh dashboard" title="Refresh dashboard"><RefreshCw size={18} className={refreshing ? 'spin' : ''} /></button><NotificationBell inbox={inbox} onOpen={onNotifications} /><button className="top-avatar profile-avatar-button" onClick={onProfile} aria-label="Open your profile" title="Your profile">{user?.email?.[0]?.toUpperCase() || 'U'}</button></div></header>;
}

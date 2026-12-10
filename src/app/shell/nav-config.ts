import { Activity, BarChart3, Bell, CircleCheck, Handshake, LayoutDashboard, Settings2, ShieldCheck, UserRound, Users, UsersRound, type LucideIcon } from 'lucide-react';
import type { User } from '../../features/auth/auth-api';
import type { View } from '../workspace-route';

export type NavItem = { id: View; label: string; icon: LucideIcon };

export const VIEW_TITLES: Record<View, string> = {
  overview: 'Overview', campaigns: 'Campaigns', activity: 'Activity', analytics: 'Analytics', leads: 'Leads',
  affiliates: 'Affiliates', 'admin-affiliates': 'Affiliate management',
  notifications: 'Notifications', billing: 'Billing', profile: 'Profile', users: 'Users & clients', 'admin-billing': 'Billing management',
};

export function navItems(user: User | null): NavItem[] {
  const base: NavItem[] = [
    { id: 'overview', label: VIEW_TITLES.overview, icon: LayoutDashboard },
    { id: 'campaigns', label: VIEW_TITLES.campaigns, icon: Settings2 },
    { id: 'activity', label: VIEW_TITLES.activity, icon: Activity },
    { id: 'analytics', label: VIEW_TITLES.analytics, icon: BarChart3 },
    { id: 'leads', label: VIEW_TITLES.leads, icon: UsersRound },
    { id: 'notifications', label: VIEW_TITLES.notifications, icon: Bell },
    { id: 'billing', label: VIEW_TITLES.billing, icon: CircleCheck },
    { id: 'affiliates', label: VIEW_TITLES.affiliates, icon: Handshake },
    { id: 'profile', label: VIEW_TITLES.profile, icon: UserRound },
  ];
  return user?.role === 'ADMIN'
    ? [...base, { id: 'users', label: VIEW_TITLES.users, icon: Users }, { id: 'admin-billing', label: VIEW_TITLES['admin-billing'], icon: Settings2 }, { id: 'admin-affiliates', label: VIEW_TITLES['admin-affiliates'], icon: ShieldCheck }]
    : base;
}

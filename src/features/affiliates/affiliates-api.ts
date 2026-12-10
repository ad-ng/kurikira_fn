import { request } from '../../shared/http';

export type Offer = { commissionAmount: number };
type Profile = { code: string; createdAt: string };
export type Summary = { registered: number; converted: number; earned: number };
export type Referral = {
  clientId: string;
  createdAt: string;
  commission: { amount: number; earnedAt: string } | null;
};
export type Page<T> = { rows: T[]; page: number; pageSize: number; total: number };
type AdminReferral = Referral & {
  customer: { email: string };
  affiliate: { code: string; user: { email: string } };
};
type AdminAffiliate = Profile & { user: { email: string; isActive: boolean }; _count: { referrals: number } };
type Dashboard = Offer & ({ profile: null } | { profile: Profile; summary: Summary; referrals: Page<Referral> });
type AdminDashboard = Offer & {
  updatedAt: string;
  summary: Summary;
  referrals: Page<AdminReferral>;
  affiliates: Page<AdminAffiliate>;
};

export const affiliatesApi = {
  offer: () => request<Offer>('/api/affiliates/offer'),
  dashboard: (page: number) => request<Dashboard>(`/api/affiliates?page=${page}`),
  join: () => request<Profile>('/api/affiliates/join', { method: 'POST' }),
  admin: (page: number, affiliatePage: number) =>
    request<AdminDashboard>(`/api/affiliates/admin?page=${page}&affiliatePage=${affiliatePage}`),
  updateRate: (commissionAmount: number) => request<Offer>('/api/affiliates/admin/rate', {
    method: 'PATCH',
    body: JSON.stringify({ commissionAmount }),
  }),
};

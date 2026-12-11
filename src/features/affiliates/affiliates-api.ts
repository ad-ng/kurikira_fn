import { request } from '../../shared/http';

export type Offer = { commissionAmount: number };
type Profile = { code: string; createdAt: string };
export type Summary = { registered: number; converted: number; earned: number };
export type PayoutStatus = 'all' | 'unpaid' | 'paid';
type Payout = { paidAt: string | null; paidBy: string | null; paymentReference: string | null };
export type Referral = {
  clientId: string;
  createdAt: string;
  commission: { amount: number; earnedAt: string } | null;
};
export type Page<T> = { rows: T[]; page: number; pageSize: number; total: number };
export type AdminReferral = Omit<Referral, 'commission'> & {
  commission: (NonNullable<Referral['commission']> & Payout) | null;
  customer: { email: string };
  affiliate: { code: string; user: { email: string } };
};
type AdminAffiliate = Profile & { user: { email: string; isActive: boolean }; _count: { referrals: number }; owed: number };
type Dashboard = Offer & ({ profile: null } | { profile: Profile; summary: Summary; referrals: Page<Referral> });
type AdminDashboard = Offer & {
  updatedAt: string;
  summary: Summary & { owed: number; paid: number };
  referrals: Page<AdminReferral>;
  affiliates: Page<AdminAffiliate>;
};

export const affiliatesApi = {
  offer: () => request<Offer>('/api/affiliates/offer'),
  dashboard: (page: number) => request<Dashboard>(`/api/affiliates?page=${page}`),
  join: () => request<Profile>('/api/affiliates/join', { method: 'POST' }),
  admin: (page: number, affiliatePage: number, payoutStatus: PayoutStatus) =>
    request<AdminDashboard>(`/api/affiliates/admin?page=${page}&affiliatePage=${affiliatePage}${payoutStatus === 'all' ? '' : `&payoutStatus=${payoutStatus}`}`),
  markPaid: (referralId: string, paymentReference: string) => request<Payout>(`/api/affiliates/admin/commissions/${encodeURIComponent(referralId)}/pay`, {
    method: 'PATCH',
    body: JSON.stringify({ paymentReference }),
  }),
  updateRate: (commissionAmount: number) => request<Offer>('/api/affiliates/admin/rate', {
    method: 'PATCH',
    body: JSON.stringify({ commissionAmount }),
  }),
};

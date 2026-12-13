import { request } from "../../shared/http";

export type AccessStatus =
  | "TRIAL"
  | "PAID"
  | "GRANTED"
  | "EXPIRED_TRIAL"
  | "EXPIRED_SUBSCRIPTION"
  | "SUSPENDED"
  | "NONE";
export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "UNCERTAIN";
export type Environment = "PRODUCTION" | "SANDBOX";
export const manualPaymentProvider = "MANUAL";
type Period = {
  startsAt: string;
  endsAt: string;
  payment?: { planName: string };
};
export type Grant = {
  id: string;
  startsAt: string;
  endsAt: string | null;
  revokedAt?: string | null;
  reason?: string;
};
export type Subscription = {
  status: AccessStatus;
  allowed: boolean;
  suspended: boolean;
  trial: (Period & { id: string }) | null;
  paid: Period | null;
  scheduled: Period | null;
  manual: Grant | null;
  paidEndsAt: string | null;
  prepaidThrough: string | null;
  trialDaysRemaining: number;
  paidDaysRemaining: number;
};
export type Plan = {
  id: string;
  name: string;
  description: string;
  features: string[];
  amount: number;
  currency: string;
  durationDays: number;
  trialDays: number;
  available: boolean;
  trialReminderDays: number[];
  paidReminderDays: number[];
  updatedAt: string;
};
export type Payment = {
  id: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  durationDays: number;
  planName: string;
  environment: Environment;
  provider: string;
  failureCode: string | null;
  createdAt: string;
  verifiedAt: string | null;
};
export type Provider = {
  id: string;
  name: string;
  prefix: string;
  currency: string;
  min: string;
  max: string;
  minMonths: number;
  maxMonths: number;
  status: string;
  pinInstructions: string[];
};
export type CheckoutQuote = {
  provider: string;
  phone: string;
  months: number;
  expectedAmount: number;
  expectedDurationDays: number;
  expectedCurrency: string;
};
export type BillingSummary = {
  plan: Plan;
  subscription: Subscription;
  enforcementEnabled: boolean;
};
export type Dashboard = BillingSummary & {
  payments: Payment[];
  openPayment: Payment | null;
  page: number;
  count: number;
};
export type Workspace = {
  id: string;
  name: string;
  createdAt: string;
  customer?: { id: string; email: string; createdAt: string };
  subscription: Subscription;
  latestPayment: Payment | null;
  totalPayments: number;
};
export type Audit = {
  id: string;
  adminId: string;
  action: string;
  reason: string;
  previous: Subscription;
  resulting: Subscription;
  createdAt: string;
};
export type WorkspaceDetail = Pick<
  Workspace,
  "id" | "name" | "createdAt" | "subscription"
> & {
  plan?: Pick<Plan, "currency" | "durationDays" | "updatedAt">;
  billingGrants: Grant[];
  billingTrials: (Period & { id: string; cancelledAt?: string | null })[];
  billingPeriods: Period[];
  revision: string;
  users: { id: string; email: string; createdAt: string; role: string }[];
  audit: Audit[];
  auditTotal: number;
  page: number;
  pageSize: number;
};
export type AdminPayment = Payment & { client: { id: string; name: string } };
export type PaymentDetail = AdminPayment & {
  events: {
    id: string;
    status: PaymentStatus;
    source: string;
    code: string | null;
    createdAt: string;
  }[];
  period: Period | null;
  nextCheckAt: string | null;
  checkAttempts: number;
};
export type Page<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
};
export type AdminOverview = {
  registeredCustomers: number;
  workspaces: number;
  statuses: Record<AccessStatus, number>;
  payments: Partial<Record<PaymentStatus, number>>;
  collected: { currency: string; amount: number }[];
  collectedThisMonth: { currency: string; amount: number }[];
  estimatedMonthlyRevenue: { currency: string; estimate: string }[];
  plan: Plan;
};

const base = "/api/billing";
const admin = "/api/admin/billing";
export const billingApi = {
  offer: () =>
    request<
      Pick<
        Plan,
        | "name"
        | "description"
        | "features"
        | "amount"
        | "currency"
        | "durationDays"
        | "trialDays"
        | "available"
      >
    >(`${base}/offer`),
  summary: (signal?: AbortSignal) => request<BillingSummary>(`${base}/summary`, { signal }),
  dashboard: (page: number) => request<Dashboard>(`${base}?page=${page}`),
  providers: () =>
    request<{ environment: Environment; providers: Provider[] }>(
      `${base}/providers`,
    ),
  payment: (id: string, signal?: AbortSignal) =>
    request<Payment>(`${base}/payments/${encodeURIComponent(id)}`, { signal }),
  initiate: (data: CheckoutQuote & { idempotencyKey: string }) =>
    request<Payment>(`${base}/payments`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  overview: () => request<AdminOverview>(admin),
  workspaces: (query: URLSearchParams) =>
    request<Page<Workspace>>(`${admin}/workspaces?${query}`),
  workspace: (id: string, page = 1) =>
    request<WorkspaceDetail>(
      `${admin}/workspaces/${encodeURIComponent(id)}?page=${page}`,
    ),
  changeAccess: (id: string, body: Record<string, unknown>) =>
    request(`${admin}/workspaces/${encodeURIComponent(id)}/access`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  payments: (query: URLSearchParams) =>
    request<Page<AdminPayment>>(`${admin}/payments?${query}`),
  adminPayment: (id: string) =>
    request<PaymentDetail>(`${admin}/payments/${encodeURIComponent(id)}`),
  reconcile: (id: string) =>
    request<PaymentDetail>(
      `${admin}/payments/${encodeURIComponent(id)}/reconcile`,
      { method: "POST" },
    ),
  updatePlan: (data: Plan & { reason: string }) =>
    request<Plan>(`${admin}/plan`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

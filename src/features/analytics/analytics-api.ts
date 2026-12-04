import { request } from "../../shared/http";

export type Performance = {
  matched: number;
  accepted: number;
  publicReplies: number;
  rejected: number;
  needsReview: number;
  pending: number;
  leads: number;
  customers: number;
  clicks: number;
  clickedMessages: number;
  acceptanceRate: number;
  clickRate: number;
};

export type AnalyticsReport = {
  days: number;
  generatedAt: string;
  summary: Performance;
  campaigns: (Performance & {
    id: string | null;
    keyword: string;
    mediaId: string;
    active: boolean;
    account: { username: string | null };
  })[];
  timeline: { date: string; matched: number; accepted: number }[];
};

export const analyticsApi = {
  analytics: (days: number, campaignId?: string) =>
    request<AnalyticsReport>(
      `/api/analytics?${new URLSearchParams({ days: String(days), ...(campaignId ? { campaignId } : {}) })}`,
    ),
};

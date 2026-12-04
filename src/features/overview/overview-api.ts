import { request } from "../../shared/http";

export type Overview = {
  activeCampaigns: number;
  accepted: number;
  rejected: number;
  needsReview: number;
  pending: number;
  lastWebhookAt: string | null;
};

export const overviewApi = {
  overview: () => request<Overview>("/api/overview"),
};

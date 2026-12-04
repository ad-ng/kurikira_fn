import { request } from "../../shared/http";
import type { CommentStatus } from "../activity/activity-api";
import type { QualificationSession } from "../qualification/qualification-api";

export type LeadStage = "NEW" | "CONTACTED" | "CUSTOMER" | "LOST";

export type Lead = {
  id: string;
  authorId: string;
  username: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  notes: string;
  stage: LeadStage;
  firstCampaignId: string | null;
  firstCampaignKeyword: string | null;
  lastCommentAt: string;
  createdAt: string;
  updatedAt: string;
  account: { id: string; username: string | null };
  _count: { comments: number };
};

export type LeadDetail = Lead & {
  qualificationSessions: QualificationSession[];
  comments: {
    id: string;
    text: string;
    createdAt: string;
    status: CommentStatus;
    campaignId: string | null;
    campaignKeyword: string | null;
    publicReplyStatus: CommentStatus | null;
  }[];
};

export type LeadPage = {
  leads: Lead[];
  total: number;
  page: number;
  pageSize: number;
  stages: Partial<Record<LeadStage, number>>;
};

export const leadsApi = {
  leads: (search: string, stage: string, page: number, campaignId?: string) =>
    request<LeadPage>(
      `/api/leads?${new URLSearchParams({ search, page: String(page), ...(stage ? { stage } : {}), ...(campaignId ? { campaignId } : {}) })}`,
    ),
  lead: (id: string) =>
    request<LeadDetail>(`/api/leads/${encodeURIComponent(id)}`),
  updateLead: (
    id: string,
    data: Pick<Lead, "name" | "email" | "phone" | "notes" | "stage">,
  ) =>
    request<LeadDetail>(`/api/leads/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

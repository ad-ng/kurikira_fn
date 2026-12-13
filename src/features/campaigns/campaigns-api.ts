import { request } from "../../shared/http";
import type { InstagramPost, InstagramPostThumbnail } from "../instagram/instagram-api";
import type { QualificationFlow } from "../qualification/qualification-api";

export type Campaign = {
  id: string;
  accountId: string;
  mediaId: string;
  mediaPreview?: (Pick<InstagramPost, "id" | "timestamp"> & InstagramPostThumbnail & { caption?: string | null }) | null;
  keyword: string;
  additionalKeywords?: string[];
  matchAnyComment?: boolean;
  templateId?: string | null;
  template?: { name: string } | null;
  replyText: string;
  publicReplyText: string | null;
  qualificationFlow: QualificationFlow | null;
  demoLink: string;
  active: boolean;
  createdAt: string;
};

export const campaignsApi = {
  campaigns: () => request<Campaign[]>("/api/campaigns"),
  createCampaign: (
    data: Pick<
      Campaign,
      | "accountId"
      | "mediaId"
      | "additionalKeywords"
      | "matchAnyComment"
      | "replyText"
      | "publicReplyText"
      | "qualificationFlow"
      | "demoLink"
      | "active"
    > & { keyword?: string },
  ) =>
    request<Campaign>("/api/campaigns", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteCampaign: (id: string) =>
    request<void>(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  updateCampaign: (
    id: string,
    data: Partial<
      Pick<
        Campaign,
        | "mediaId"
        | "keyword"
        | "additionalKeywords"
        | "matchAnyComment"
        | "replyText"
        | "publicReplyText"
        | "qualificationFlow"
        | "demoLink"
        | "active"
      >
    >,
  ) =>
    request<Campaign>(`/api/campaigns/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

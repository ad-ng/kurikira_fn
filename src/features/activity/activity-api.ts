import { request } from "../../shared/http";

export type CommentStatus =
  | "PENDING"
  | "IGNORED"
  | "SENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "UNCERTAIN"
  | "CANCELLED";

export type Comment = {
  id: string;
  commentId: string;
  mediaId: string;
  text: string;
  status: CommentStatus;
  metaMessageId: string | null;
  metaErrorCode: string | null;
  publicReplyStatus: CommentStatus | null;
  publicReplyErrorCode: string | null;
  publicReplyClaimedAt: string | null;
  createdAt: string;
  claimedAt: string | null;
  completedAt: string | null;
  campaign: { id: string; keyword: string } | null;
};

export const activityApi = {
  comments: () => request<Comment[]>("/api/comments"),
  retry: (id: string, kind: "private" | "public", confirmedMissing = false) =>
    request<{ queued: boolean }>(`/api/comments/${encodeURIComponent(id)}/retry/${kind}`, {
      method: "POST",
      body: JSON.stringify({ confirmedMissing }),
    }),
};

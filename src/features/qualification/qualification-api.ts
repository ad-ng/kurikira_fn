import { request } from "../../shared/http";
import type { CommentStatus } from "../activity/activity-api";

export type QualificationQuestion = {
  id: string;
  label: string;
  prompt: string;
  type: "TEXT" | "NUMBER" | "CHOICE";
  options: string[];
};

export type QualificationFlow = {
  questions: QualificationQuestion[];
  completionMessage: string;
  startButtonLabel?: string;
};

export const defaultStartButtonLabel = "Get started";

export type PreviewButtonFormat = {
  attachedButtonsAvailable: boolean;
  maxButtons: number;
  maxTextBytes: number;
};

export type QualificationSession = {
  id: string;
  campaignKeyword: string;
  state: "WAITING" | "COMPLETED" | "STOPPED" | "NEEDS_REVIEW";
  initialAccepted: boolean;
  awaitingReply: boolean;
  questions: QualificationQuestion[];
  answers: {
    questionId: string;
    label: string;
    question: string;
    answer: string;
    answeredAt: string;
  }[];
  nextQuestion: number;
  updatedAt: string;
  createdAt: string;
  replies: { id: string; status: CommentStatus; errorCode: string | null; nextAttemptAt: string }[];
};

export const qualificationApi = {
  previewButtonFormat: () => request<PreviewButtonFormat>("/api/instagram/preview-button-format"),
  messagingStatus: (accountId: string) =>
    request<{ enabled: boolean; lastReplyAt: string | null }>(
      `/api/accounts/${encodeURIComponent(accountId)}/messaging`,
    ),
  enableMessaging: (accountId: string) =>
    request<{ enabled: boolean; lastReplyAt: string | null }>(
      `/api/accounts/${encodeURIComponent(accountId)}/messaging`,
      { method: "POST" },
    ),
  stopQualification: (leadId: string) =>
    request<{ stopped: boolean }>(
      `/api/leads/${encodeURIComponent(leadId)}/qualification/stop`,
      { method: "POST" },
    ),
  retryReply: (leadId: string, replyId: string, confirmedMissing = false) =>
    request<{ queued: boolean }>(
      `/api/leads/${encodeURIComponent(leadId)}/qualification/replies/${encodeURIComponent(replyId)}/retry`,
      { method: "POST", body: JSON.stringify({ confirmedMissing }) },
    ),
};

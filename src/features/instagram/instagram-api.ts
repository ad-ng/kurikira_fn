import { request } from "../../shared/http";

export type Account = {
  id: string;
  username: string | null;
  tokenExpiresAt: string | null;
  createdAt: string;
  connectionStatus?: "connected" | "reconnect_required" | "disconnected";
  blockedCapabilities?: string[];
};

export type InstagramPostKind = "reel" | "photo" | "carousel";

export type InstagramPost = {
  kind: InstagramPostKind;
  id: string;
  caption: string | null;
  permalink: string | null;
  thumbnailUrl: string | null;
  timestamp: string | null;
};

export type InstagramPostThumbnail = {
  thumbnailUrl: string | null;
  kind?: InstagramPostKind;
};

export type InstagramPostPage = {
  items: InstagramPost[];
  nextCursor: string | null;
  complete: boolean;
  refreshing?: boolean;
};

export const instagramApi = {
  accounts: () => request<Account[]>("/api/accounts"),
  connectUrl: () => request<{ url: string }>("/api/instagram/connect-url"),
  replacementUrl: (accountId: string) =>
    request<{ url: string }>(
      `/api/accounts/${encodeURIComponent(accountId)}/replacement-url`,
      { method: "POST" },
    ),
  pendingInstagram: () =>
    request<{ needsAccountId: boolean }>("/api/instagram/pending"),
  completeInstagram: (accountId: string) =>
    request<{ account: Account }>("/api/instagram/complete", {
      method: "POST",
      body: JSON.stringify({ accountId }),
    }),
  postPage: (
    accountId: string,
    options: { refresh?: boolean; after?: string } = {},
  ) => {
    const query = new URLSearchParams();
    if (options.refresh) query.set("refresh", "1");
    if (options.after) query.set("after", options.after);
    return request<InstagramPostPage>(
      `/api/accounts/${encodeURIComponent(accountId)}/posts${query.size ? `?${query}` : ""}`,
    );
  },
  disconnectInstagram: (accountId: string) =>
    request<{ disconnected: boolean; cancelled: number }>(
      `/api/accounts/${encodeURIComponent(accountId)}/connection`,
      { method: "DELETE" },
    ),
};

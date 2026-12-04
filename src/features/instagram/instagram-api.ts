import { request } from "../../shared/http";

export type Account = {
  id: string;
  username: string | null;
  tokenExpiresAt: string | null;
  createdAt: string;
  connectionStatus?: "connected" | "reconnect_required" | "disconnected";
  blockedCapabilities?: string[];
};

export type Reel = {
  id: string;
  caption: string | null;
  permalink: string | null;
  thumbnailUrl: string | null;
  timestamp: string | null;
};

export type ReelPage = {
  items: Reel[];
  nextCursor: string | null;
  complete: boolean;
  refreshing?: boolean;
};

export const instagramApi = {
  accounts: () => request<Account[]>("/api/accounts"),
  connectUrl: () => request<{ url: string }>("/api/instagram/connect-url"),
  pendingInstagram: () =>
    request<{ needsAccountId: boolean }>("/api/instagram/pending"),
  completeInstagram: (accountId: string) =>
    request<{ account: Account }>("/api/instagram/complete", {
      method: "POST",
      body: JSON.stringify({ accountId }),
    }),
  reels: (accountId: string, refresh = false) =>
    request<Reel[]>(
      `/api/accounts/${encodeURIComponent(accountId)}/reels${refresh ? "?refresh=1" : ""}`,
    ),
  reelPage: (
    accountId: string,
    options: { refresh?: boolean; after?: string } = {},
  ) =>
    request<ReelPage | Reel[]>(
      `/api/accounts/${encodeURIComponent(accountId)}/reels?${new URLSearchParams(
        {
          page: "1",
          ...(options.refresh ? { refresh: "1" } : {}),
          ...(options.after ? { after: options.after } : {}),
        },
      )}`,
    ).then((result) =>
      Array.isArray(result)
        ? ({ items: result, nextCursor: null, complete: true } as ReelPage)
        : result,
    ),
  disconnectInstagram: (accountId: string) =>
    request<{ disconnected: boolean; cancelled: number }>(
      `/api/accounts/${encodeURIComponent(accountId)}/connection`,
      { method: "DELETE" },
    ),
};

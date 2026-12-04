import { request } from "../../shared/http";

export type WorkspaceNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  notifications: WorkspaceNotification[];
  unreadCount: number;
  nextCursor: string | null;
  fetchedAt: string;
};

export const notificationsApi = {
  notifications: (cursor?: string) =>
    request<NotificationPage>(
      `/api/notifications${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    ),
  readNotification: (id: string) =>
    request<{ read: true }>(
      `/api/notifications/${encodeURIComponent(id)}/read`,
      { method: "PATCH" },
    ),
  readAllNotifications: (before: string) =>
    request<{ read: true }>("/api/notifications/read-all", {
      method: "POST",
      body: JSON.stringify({ before }),
    }),
};

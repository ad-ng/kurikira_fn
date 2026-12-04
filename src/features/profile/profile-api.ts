import { request } from "../../shared/http";
import type { UserRole } from "../auth/auth-api";

export type Profile = {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
  emailNotificationsEnabled: boolean;
  notificationDigest: "DAILY" | "WEEKLY" | "NONE";
  client: { name: string };
};

export const profileApi = {
  profile: () => request<Profile>("/api/profile"),
  updateProfile: (
    data: Pick<Profile, "emailNotificationsEnabled" | "notificationDigest">,
  ) =>
    request<Profile>("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

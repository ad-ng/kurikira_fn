import { request } from "../../shared/http";
import type { User, UserRole } from "../auth/auth-api";

export type ManagedUser = User & {
  isActive: boolean;
  createdAt: string;
  client: { id: string; name: string };
};

export type UserInput = {
  email: string;
  clientName: string;
  role: UserRole;
  password?: string;
  isActive?: boolean;
};

export type UserPage = {
  users: ManagedUser[];
  total: number;
  page: number;
  pageSize: number;
};

export const usersApi = {
  users: (search: string, page: number) =>
    request<UserPage>(
      `/api/admin/users?${new URLSearchParams({ search, page: String(page) })}`,
    ),
  createUser: (data: UserInput) =>
    request<ManagedUser>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateUser: (id: string, data: Partial<UserInput>) =>
    request<ManagedUser>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

import { request } from "../../shared/http";

export type UserRole = "CLIENT" | "ADMIN";

export type EmailChallenge = {
  authenticated: false;
  verificationRequired: true;
  email: string;
  verificationId: string;
  expiresIn: number;
  resendAfter: number;
  message: string;
};

export type User = { id: string; email: string; role: UserRole };

export const authApi = {
  session: () =>
    request<{ authenticated: boolean; user: User | null }>("/auth/session"),
  login: (email: string, password: string) =>
    request<{ authenticated: boolean; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, referralCode?: string) =>
    request<EmailChallenge>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, referralCode }),
    }),
  verifyEmail: (email: string, verificationId: string, code: string) =>
    request<{ authenticated: true; user: User }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, verificationId, code }),
    }),
  resendVerification: (email: string, verificationId: string) =>
    request<EmailChallenge>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email, verificationId }),
    }),
  forgotPassword: (email: string) =>
    request<EmailChallenge>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (
    email: string,
    verificationId: string,
    code: string,
    password: string,
  ) =>
    request<{ authenticated: false; message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, verificationId, code, password }),
    }),
  logout: () =>
    request<{ authenticated: boolean }>("/auth/session", { method: "DELETE" }),
};

import { apiRequest } from "@/shared/lib/api-client";

import type { SignInData, SignUpData } from "./schemas";

export type User = {
  id: string;
  name: string;
  email: string;
  created_at: string;
};

export const currentUserQueryKey = ["auth", "me"] as const;

export function fetchCurrentUser(): Promise<User> {
  return apiRequest<User>("/auth/me");
}

export function signIn(data: SignInData): Promise<User> {
  return apiRequest<User>("/auth/login", { method: "POST", body: data });
}

export function signUp(data: SignUpData): Promise<User> {
  return apiRequest<User>("/auth/register", { method: "POST", body: data });
}

export function signOut(): Promise<void> {
  return apiRequest<void>("/auth/logout", { method: "POST" });
}

export function signOutEverywhere(): Promise<void> {
  return apiRequest<void>("/auth/logout-all", { method: "POST" });
}

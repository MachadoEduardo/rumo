import type { LoginRequest, RegisterRequest, UserPublic } from "@/shared/api";
import { apiRequest } from "@/shared/lib/api-client";

import type { SignInData, SignUpData } from "./schemas";

export type User = UserPublic;

export const currentUserQueryKey = ["auth", "me"] as const;

export function fetchCurrentUser(): Promise<User> {
  return apiRequest<User>("/auth/me");
}

export function signIn(data: SignInData): Promise<User> {
  return apiRequest<User>("/auth/login", {
    method: "POST",
    body: data satisfies LoginRequest,
  });
}

export function signUp(data: SignUpData): Promise<User> {
  return apiRequest<User>("/auth/register", {
    method: "POST",
    body: data satisfies RegisterRequest,
  });
}

// TODO: replace with the generated `DemoSession` of "@/shared/api" once the types are regenerated.
type DemoSession = { user: UserPublic; match_id: string };

export function startDemo(): Promise<DemoSession> {
  return apiRequest<DemoSession>("/demo", { method: "POST" });
}

export function signOut(): Promise<void> {
  return apiRequest<void>("/auth/logout", { method: "POST" });
}

export function signOutEverywhere(): Promise<void> {
  return apiRequest<void>("/auth/logout-all", { method: "POST" });
}

// src/api/me.ts
import { apiFetch, ApiError } from "./client";

export interface User {
  sub: string;
  name?: string;
  email?: string;
  picture?: string;
  [key: string]: unknown;
}

export async function me(): Promise<{ user: User } | null> {
  try {
    // apiFetch 側で credentials: "include" 済みなのでここは不要
    return await apiFetch<{ user: User }>("/api/me", { method: "GET" });
  } catch (e) {
    // 未認証は「エラー」ではなく「未ログイン」
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

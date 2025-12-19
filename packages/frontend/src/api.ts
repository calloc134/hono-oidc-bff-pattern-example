// API Base URL - 本番環境では環境変数から取得
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8787";

// ユーザー情報の型定義
export interface User {
  sub: string;
  name?: string;
  email?: string;
  picture?: string;
  [key: string]: unknown;
}

/**
 * 認証されたユーザー情報を取得する
 * @returns ユーザー情報、未認証の場合はnull
 */
export async function me(): Promise<{ user: User } | null> {
  const res = await fetch(`${API_BASE}/api/me`, {
    method: "GET",
    credentials: "include", // ← Cookie を送る
  });

  if (res.status === 401) return null;
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ user: User }>;
}

/**
 * ログインページへリダイレクトする
 * @param returnTo ログイン後のリダイレクト先（デフォルトは現在のパス）
 */
export function login(
  returnTo = window.location.pathname + window.location.search
): void {
  const url = new URL(`${API_BASE}/auth/login`);
  url.searchParams.set("return_to", returnTo);
  window.location.assign(url.toString());
}

/**
 * ログアウトする
 */
export function logout(): void {
  window.location.assign(`${API_BASE}/auth/logout`);
}

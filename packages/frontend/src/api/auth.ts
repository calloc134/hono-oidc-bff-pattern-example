import { API_BASE, apiFetch } from "./client";

/**
 * ログインページへリダイレクトする
 * @param returnTo ログイン後のリダイレクト先（デフォルトは現在のパス）
 */
export function login(
  returnTo = window.location.pathname + window.location.search
): void {
  const url = new URL("/auth/login", API_BASE);
  url.searchParams.set("return_to", returnTo);
  window.location.assign(url.toString());
}

/**
 * ログアウトする
 */
export async function logout(): Promise<void> {
  await apiFetch<{ success: boolean }>("/auth/logout", { method: "POST" });
  return;
}

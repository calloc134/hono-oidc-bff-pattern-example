import { API_BASE } from "./client";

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
export function logout(
  returnTo = window.location.pathname + window.location.search
): void {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = new URL("/auth/logout", API_BASE).toString();

  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "return_to";
  input.value = returnTo;

  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
}

// src/api/client.ts
export const API_BASE =
  import.meta.env.VITE_API_BASE || "http://localhost:8787";

export class ApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, body: string) {
    super(body || `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = new URL(path, API_BASE);
  const res = await fetch(url.toString(), {
    credentials: "include",
    ...init,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text);
  }

  return (await res.json()) as T;
}

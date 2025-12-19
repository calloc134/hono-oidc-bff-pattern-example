import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { auth, login, requiresAuth, type OIDCEnv } from "@auth0/auth0-hono";

// 環境変数の型定義
type Bindings = {
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  AUTH0_SESSION_ENCRYPTION_KEY: string;
  BASE_URL: string;
  FRONT_ORIGIN: string;
};

const app = new Hono<OIDCEnv & { Bindings: Bindings }>();

// CORSミドルウェア - Cookie を送受信したいので credentials を true にする
app.use("*", async (c, next) => {
  const corsMiddleware = cors({
    origin: c.env.FRONT_ORIGIN,
    credentials: true,
  });
  return corsMiddleware(c, next);
});

// CSRFミドルウェア - Cookie 認証は CSRF 対策が必要
app.use("*", async (c, next) => {
  const csrfMiddleware = csrf({
    origin: c.env.FRONT_ORIGIN,
  });
  return csrfMiddleware(c, next);
});

// Auth0 (OIDC) - BFFは confidential client として動作
app.use("*", async (c, next) => {
  const authMiddleware = auth({
    domain: c.env.AUTH0_DOMAIN,
    clientID: c.env.AUTH0_CLIENT_ID,
    clientSecret: c.env.AUTH0_CLIENT_SECRET,
    baseURL: c.env.BASE_URL,
    authRequired: false, // 必要なAPIだけ認証を要求
    session: {
      secret: c.env.AUTH0_SESSION_ENCRYPTION_KEY,
      cookie: {
        sameSite: "lax",
        secure: true,
      },
    },
    authorizationParams: {
      response_type: "code",
      scope: "openid profile email",
    },
    routes: {
      login: "/auth/login",
      callback: "/auth/callback",
      logout: "/auth/logout",
    },
    customRoutes: ["login"],
  });
  return authMiddleware(c, next);
});

// ヘルスチェック
app.get("/", (c) => {
  return c.json({ message: "API is running" });
});

// 認証が必要な API（BFFの"セッション"で守る）
app.get("/api/me", requiresAuth(), async (c) => {
  const session = await c.var.auth0Client?.getSession(c);
  return c.json({ user: session?.user });
});

const DEFAULT_RETURN_TO = "/";
const MAX_RETURN_TO_LEN = 2048; // 任意（Location ヘッダ肥大化対策）

export function normalizeReturnTo(
  raw: string | null,
  frontOrigin: string
): string {
  // frontOrigin は信用する前提でも、一応 URL として妥当かチェックして origin を固定化
  let front: URL;
  try {
    front = new URL(frontOrigin);
  } catch {
    // 設定ミス
    throw new Error("Invalid FRONT_ORIGIN");
  }

  // http(s) 以外は許可しない（念のため）
  if (front.protocol !== "https:" && front.protocol !== "http:") {
    return new URL(DEFAULT_RETURN_TO, front.origin).toString();
  }

  const fallback = new URL(DEFAULT_RETURN_TO, front.origin).toString();

  if (raw == null) return fallback;

  const s = raw.trim();
  if (s === "") return fallback;
  if (s.length > MAX_RETURN_TO_LEN) return fallback;

  // 制御文字（CR/LF等）拒否：Locationヘッダ注入などを避ける
  if (/[\u0000-\u001F\u007F]/.test(s)) return fallback;

  // バックスラッシュは危険（`/\evil.com` が `//evil.com` 扱いになる系を潰す）
  // さらに `%5c`（\ のエンコード）っぽいものも拒否しておく
  if (s.includes("\\") || /%5c/i.test(s)) return fallback;

  // 「フロントドメインに対する絶対パス」だけ許可
  // - `/foo` OK
  // - `foo` NG（相対パス）
  // - `//evil.com` NG（プロトコル相対 URL）
  if (!s.startsWith("/") || s.startsWith("//")) return fallback;

  // front.origin をベースに結合して、最終的にフロント同一オリジンへ固定
  const url = new URL(s, front.origin);
  return url.toString();
}

const POST_LOGIN_PATH = "/auth/post-login";

app.get("/auth/login", (c, next) => {
  const frontOrigin = c.env.FRONT_ORIGIN;

  const raw = c.req.query("return_to") ?? null;
  const frontPath = normalizeReturnTo(raw, frontOrigin);

  // ここが「二段階」の肝：同一オリジンの中間URLへ
  const internalReturnTo = `${POST_LOGIN_PATH}?return_to=${encodeURIComponent(
    frontPath
  )}`;

  return login({ redirectAfterLogin: internalReturnTo })(c, next);
});

app.get(POST_LOGIN_PATH, requiresAuth(), (c) => {
  const frontOrigin = c.env.FRONT_ORIGIN;

  const raw = c.req.query("return_to") ?? "/";
  const safePath = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";

  const finalUrl = new URL(safePath, frontOrigin).toString();
  return c.redirect(finalUrl);
});

export default app;

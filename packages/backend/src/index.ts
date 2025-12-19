import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import {
  auth,
  login,
  logout,
  requiresAuth,
  type OIDCEnv,
} from "@auth0/auth0-hono";

// 環境変数の型定義
type Bindings = {
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  AUTH0_SESSION_ENCRYPTION_KEY: string;
  BASE_URL: string;
  FRONT_ORIGIN: string;
};

const POST_LOGOUT_PATH = "/auth/post-logout";
const POST_LOGIN_PATH = "/auth/post-login";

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
    customRoutes: ["login", "logout"],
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

const DEFAULT_RETURN_TO_PATH = "/";
const MAX_RETURN_TO_LEN = 2048; // 任意（Location ヘッダ肥大化対策）

// 制御文字の%エンコード（%00-%1F, %7F）検出
const ENCODED_CTL_RE = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;
// いわゆる CR/LF だけ明示したいならこちらでも可: /%(?:0d|0a)/i

function decodeURIComponentSafe(x: string): string | null {
  try {
    return decodeURIComponent(x);
  } catch {
    return null;
  }
}

function hasUnsafeSequences(raw: string): boolean {
  // 生の制御文字（CR/LF等）
  if (/[\u0000-\u001F\u007F]/.test(raw)) return true;

  // 文字列としての %0d%0a 等（URLエンコードされた制御文字）拒否
  if (ENCODED_CTL_RE.test(raw)) return true;

  // バックスラッシュ拒否（\\ や %5c 系）
  if (raw.includes("\\") || /%5c/i.test(raw)) return true;

  // 追加の防御: 1〜2回デコードされる経路を想定して、段階的に検査
  let t = raw;
  for (let i = 0; i < 2; i++) {
    const dec = decodeURIComponentSafe(t);
    if (dec == null || dec === t) break;
    t = dec;

    if (/[\u0000-\u001F\u007F]/.test(t)) return true;
    if (ENCODED_CTL_RE.test(t)) return true;
    if (t.includes("\\") || /%5c/i.test(t)) return true;

    // 絶対URL/スキーム/スキーム相対を“デコード後”も含めて拒否
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t)) return true; // http:, https:, javascript: 等
    if (t.startsWith("//")) return true;
  }

  return false;
}

export function normalizeReturnToPath(
  raw: string | null,
  frontOrigin: string
): string {
  let front: URL;
  try {
    front = new URL(frontOrigin);
  } catch {
    throw new Error("Invalid FRONT_ORIGIN");
  }

  const fallback = DEFAULT_RETURN_TO_PATH;
  if (raw == null) return fallback;

  const s = raw.trim();
  if (s === "" || s.length > MAX_RETURN_TO_LEN) return fallback;

  // (1) %0d%0a（URLエンコードされたCR/LF）含む制御文字シーケンス拒否
  //     + 追加でデコード経路も想定して段階チェック
  if (hasUnsafeSequences(s)) return fallback;

  // (2) 絶対URLを許容しない（パスのみ許可）
  //     「/」で始まり、かつ「//」(スキーム相対) は拒否
  if (!s.startsWith("/") || s.startsWith("//")) return fallback;

  // dot-segment 正規化（/a/../b など）も含めて正規化
  const u = new URL(s, front.origin);
  return `${u.pathname}${u.search}${u.hash}`;
}

app.get("/auth/login", (c, next) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const internalReturnTo = `${POST_LOGIN_PATH}?return_to=${encodeURIComponent(
    frontPath
  )}`;

  return login({ redirectAfterLogin: internalReturnTo })(c, next);
});

app.get(POST_LOGIN_PATH, requiresAuth(), (c) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const finalUrl = new URL(frontPath, c.env.FRONT_ORIGIN).toString();
  return c.redirect(finalUrl);
});

// ここは「ログアウト操作」なので、本当は POST + CSRF が理想ですが、
// まずはご要望通り login と同じ GET 実装例を示します。
app.post("/auth/logout", async (c, next) => {
  const body = await c.req.parseBody();
  const rawReturnTo =
    typeof body["return_to"] === "string" ? body["return_to"] : null;

  const frontPath = normalizeReturnToPath(rawReturnTo, c.env.FRONT_ORIGIN);

  const internalReturnTo = `${POST_LOGOUT_PATH}?return_to=${encodeURIComponent(
    frontPath
  )}`;

  return logout({ redirectAfterLogout: internalReturnTo })(c, next);
});

// ログアウト後はセッションが消えるので requiresAuth() は付けない
app.get(POST_LOGOUT_PATH, (c) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const finalUrl = new URL(frontPath, c.env.FRONT_ORIGIN).toString();
  return c.redirect(finalUrl);
});

export default app;

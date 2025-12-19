import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { auth, requiresAuth, type OIDCEnv } from "@auth0/auth0-hono";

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

export default app;

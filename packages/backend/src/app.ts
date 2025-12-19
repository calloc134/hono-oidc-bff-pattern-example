import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import type { AppEnv } from "./env";
import { auth0Middleware } from "./middleware/auth0";
import { apiRoutes } from "./routes/api";
import { authRoutes } from "./routes/auth";

export function createApp() {
  const app = new Hono<AppEnv>();

  // CORSミドルウェア - Cookie を送受信したいので credentials を true にする
  app.use("*", async (c, next) => {
    const mw = cors({
      origin: c.env.FRONT_ORIGIN,
      credentials: true,
    });
    return mw(c, next);
  });

  // CSRFミドルウェア - Cookie 認証は CSRF 対策が必要
  app.use("*", async (c, next) => {
    const mw = csrf({
      origin: c.env.FRONT_ORIGIN,
    });
    return mw(c, next);
  });

  // Auth0 (OIDC) - BFFは confidential client として動作
  app.use("*", auth0Middleware);

  // ヘルスチェック
  app.get("/", (c) => {
    return c.json({ message: "API is running" });
  });

  // routes
  app.route("/api", apiRoutes);
  app.route("/auth", authRoutes);

  return app;
}

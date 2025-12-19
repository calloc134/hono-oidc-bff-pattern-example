import { auth } from "@auth0/auth0-hono";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";

export const auth0Middleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const mw = auth({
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

  return mw(c, next);
};

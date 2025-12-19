import { Hono } from "hono";
import { login, logout, requiresAuth } from "@auth0/auth0-hono";
import type { AppEnv } from "../env";
import { normalizeReturnToPath } from "../utils/returnTo";

export const authRoutes = new Hono<AppEnv>();

authRoutes.get("/login", (c, next) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const internalReturnTo = `/auth/post-login?return_to=${encodeURIComponent(
    frontPath
  )}`;

  return login({ redirectAfterLogin: internalReturnTo })(c, next);
});

authRoutes.get("/post-login", requiresAuth(), (c) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const finalUrl = new URL(frontPath, c.env.FRONT_ORIGIN).toString();
  return c.redirect(finalUrl);
});

authRoutes.post("/logout", async (c, next) => {
  const body = await c.req.parseBody();
  const rawReturnTo =
    typeof body["return_to"] === "string" ? body["return_to"] : null;

  const frontPath = normalizeReturnToPath(rawReturnTo, c.env.FRONT_ORIGIN);

  const internalReturnTo = `/auth/post-logout?return_to=${encodeURIComponent(
    frontPath
  )}`;

  return logout({ redirectAfterLogout: internalReturnTo })(c, next);
});

authRoutes.get("/post-logout", (c) => {
  const frontPath = normalizeReturnToPath(
    c.req.query("return_to") || null,
    c.env.FRONT_ORIGIN
  );

  const finalUrl = new URL(frontPath, c.env.FRONT_ORIGIN).toString();
  return c.redirect(finalUrl);
});

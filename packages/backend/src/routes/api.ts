import { Hono } from "hono";
import { requiresAuth } from "@auth0/auth0-hono";
import type { AppEnv } from "../env";

export const apiRoutes = new Hono<AppEnv>();

apiRoutes.get("/me", requiresAuth(), async (c) => {
  const session = await c.var.auth0Client?.getSession(c);
  return c.json({ user: session?.user });
});

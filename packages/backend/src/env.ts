import type { OIDCEnv } from "@auth0/auth0-hono";

export type Bindings = {
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_CLIENT_SECRET: string;
  AUTH0_SESSION_ENCRYPTION_KEY: string;
  BASE_URL: string;
  FRONT_ORIGIN: string;
};

export type AppEnv = OIDCEnv & { Bindings: Bindings };

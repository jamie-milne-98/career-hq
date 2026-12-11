import type { JWTVerifyGetKey } from 'jose';

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ENVIRONMENT: 'development' | 'production';
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ALLOWED_EMAIL: string;
  SERVICE_TOKENS: string;
  MCP_BEARER_SHA256?: string;
}

export type AppDeps = {
  getAccessKey: (env: Env) => JWTVerifyGetKey;
  now: () => Date;
};

export type Scope = 'app' | 'ingest' | 'mcp';

export type Principal =
  | { kind: 'human'; email: string; scopes: Scope[] }
  | { kind: 'service'; label: string; scopes: Scope[] };

export type AppEnv = { Bindings: Env; Variables: { principal: Principal } };

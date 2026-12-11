import type { MiddlewareHandler } from 'hono';
import { jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { AppDeps, AppEnv, Env, Principal, Scope } from '../env';

export type AccessClaims = { email?: string; common_name?: string; sub?: string };

const SCOPES: readonly Scope[] = ['app', 'ingest', 'mcp'];

/** Verifies a Cloudflare Access JWT. Returns null on any failure; never throws, never logs the token. */
export async function verifyAccessJwt(
  token: string,
  opts: { teamDomain: string; aud: string; getKey: JWTVerifyGetKey },
): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, opts.getKey, {
      issuer: `https://${opts.teamDomain}`,
      audience: opts.aud,
      algorithms: ['RS256'],
    });
    return payload as AccessClaims;
  } catch {
    return null;
  }
}

type ServiceTokens = Record<string, { label: string; scopes: Scope[] }>;

function parseServiceTokens(raw: string | undefined): ServiceTokens | null {
  try {
    const parsed: unknown = JSON.parse(raw || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const out: ServiceTokens = {};
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      const entry = v as { label?: unknown; scopes?: unknown };
      if (typeof entry?.label !== 'string' || !Array.isArray(entry.scopes)) return null;
      out[id] = { label: entry.label, scopes: entry.scopes.filter((s): s is Scope => SCOPES.includes(s as Scope)) };
    }
    return out;
  } catch {
    return null;
  }
}

export function principalFrom(claims: AccessClaims, env: Env): Principal | null {
  if (claims.email && env.ALLOWED_EMAIL && claims.email.toLowerCase() === env.ALLOWED_EMAIL.toLowerCase()) {
    return { kind: 'human', email: env.ALLOWED_EMAIL, scopes: ['app'] };
  }
  if (claims.common_name) {
    const svc = parseServiceTokens(env.SERVICE_TOKENS)?.[claims.common_name];
    if (svc) return { kind: 'service', label: svc.label, scopes: [...svc.scopes] };
  }
  return null;
}

export function sourceOf(p: Principal): string {
  return p.kind === 'human' ? 'app' : p.label;
}

function devPrincipal(header: string | undefined, env: Env): Principal | null {
  switch (header) {
    case 'human':
      return { kind: 'human', email: env.ALLOWED_EMAIL, scopes: ['app'] };
    case 'claude':
      return { kind: 'service', label: 'claude', scopes: ['mcp'] };
    case 'job-scan':
      return { kind: 'service', label: 'job-scan', scopes: ['ingest'] };
    default:
      return null;
  }
}

async function sha256Hex(s: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function bearerPrincipal(authorization: string | undefined, env: Env): Promise<Principal | null> {
  const expected = env.MCP_BEARER_SHA256?.trim().toLowerCase();
  const m = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!expected || !m) return null;
  return constantTimeEqual(await sha256Hex(m[1]!), expected)
    ? { kind: 'service', label: 'claude', scopes: ['mcp'] }
    : null;
}

export function requireScope(scope: Scope, deps: AppDeps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const env = c.env;
    if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ALLOWED_EMAIL || !parseServiceTokens(env.SERVICE_TOKENS)) {
      return c.json({ error: 'not_configured' }, 503);
    }

    let principal: Principal | null = null;
    if (env.ENVIRONMENT === 'development') principal = devPrincipal(c.req.header('X-Dev-Principal'), env);

    if (!principal) {
      const token = c.req.header('Cf-Access-Jwt-Assertion');
      if (token) {
        const claims = await verifyAccessJwt(token, {
          teamDomain: env.ACCESS_TEAM_DOMAIN,
          aud: env.ACCESS_AUD,
          getKey: deps.getAccessKey(env),
        });
        if (!claims) return c.json({ error: 'unauthorised' }, 401);
        principal = principalFrom(claims, env);
        if (!principal) return c.json({ error: 'forbidden' }, 403);
      } else if (scope === 'mcp') {
        principal = await bearerPrincipal(c.req.header('Authorization'), env);
      }
    }

    if (!principal) return c.json({ error: 'unauthorised' }, 401);
    if (!principal.scopes.includes(scope)) return c.json({ error: 'forbidden' }, 403);
    c.set('principal', principal);
    await next();
  };
}

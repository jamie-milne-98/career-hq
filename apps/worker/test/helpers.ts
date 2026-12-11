import { env, SELF } from 'cloudflare:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from 'jose';
import type { Env } from '../src/env';

export async function makeAccessKeys(): Promise<{
  getKey: JWTVerifyGetKey;
  sign: (claims: Record<string, unknown>, opts?: { aud?: string; iss?: string; expiresIn?: string }) => Promise<string>;
}> {
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256', use: 'sig' };
  const getKey = createLocalJWKSet({ keys: [jwk] });
  const sign = (claims: Record<string, unknown>, opts: { aud?: string; iss?: string; expiresIn?: string } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuer(opts.iss ?? 'https://team.cloudflareaccess.com')
      .setAudience(opts.aud ?? 'aud-test')
      .setIssuedAt()
      .setExpirationTime(opts.expiresIn ?? '5m')
      .sign(privateKey);
  return { getKey, sign };
}

export function prodEnv(overrides: Partial<Env> = {}): Env {
  return {
    ...(env as unknown as Env),
    ENVIRONMENT: 'production',
    ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com',
    ACCESS_AUD: 'aud-test',
    ALLOWED_EMAIL: 'jamie@example.com',
    SERVICE_TOKENS:
      '{"claude-id.access":{"label":"claude","scopes":["mcp"]},"jobscan-id.access":{"label":"job-scan","scopes":["ingest"]}}',
    MCP_BEARER_SHA256: undefined,
    ...overrides,
  };
}

export function asJamie(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Dev-Principal', 'human');
  headers.set('content-type', 'application/json');
  return SELF.fetch(`https://career.test${path}`, { ...init, headers });
}

export async function count(sql: string): Promise<number> {
  return (await env.DB.prepare(sql).first<{ n: number }>())!.n;
}

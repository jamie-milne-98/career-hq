import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import { createApp } from './app';
import type { Env } from './env';

const jwks = new Map<string, JWTVerifyGetKey>();
const app = createApp({
  getAccessKey: (env: Env) => {
    let set = jwks.get(env.ACCESS_TEAM_DOMAIN);
    if (!set) {
      set = createRemoteJWKSet(new URL(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
      jwks.set(env.ACCESS_TEAM_DOMAIN, set);
    }
    return set;
  },
  now: () => new Date(),
});

export default { fetch: app.fetch } satisfies ExportedHandler<Env>;

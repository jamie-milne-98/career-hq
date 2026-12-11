/** Thrown when Access no longer lets the app through: the session cookie has expired or was never set. */
export class SignedOutError extends Error {
  constructor() {
    super('signed out');
    this.name = 'SignedOutError';
  }
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`request failed with status ${status}`);
    this.status = status;
    this.name = 'ApiError';
  }
}

export type Api = {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown, opts?: { idempotencyKey?: string }): Promise<T>;
  /** Sends a POST and returns the raw response; throws SignedOutError like the others. */
  send(path: string, body: unknown, opts?: { idempotencyKey?: string }): Promise<Response>;
};

const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

export function createApi(fetchImpl: typeof fetch): Api {
  async function request(path: string, init: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await fetchImpl(path, { ...init, redirect: 'manual', credentials: 'include' });
    } catch (e) {
      // Access answers a cross-origin login redirect that fetch reports as a network error.
      if (e instanceof TypeError && isOnline()) throw new SignedOutError();
      throw e;
    }
    if (res.type === 'opaqueredirect' || res.status === 401) throw new SignedOutError();
    return res;
  }

  function postInit(body: unknown, opts?: { idempotencyKey?: string }): RequestInit {
    const headers = new Headers({ 'content-type': 'application/json' });
    if (opts?.idempotencyKey) headers.set('Idempotency-Key', opts.idempotencyKey);
    return { method: 'POST', headers, body: JSON.stringify(body) };
  }

  async function json<T>(res: Response): Promise<T> {
    if (!res.ok) throw new ApiError(res.status);
    return (await res.json()) as T;
  }

  return {
    get: async <T,>(path: string) => json<T>(await request(path, { method: 'GET', headers: { accept: 'application/json' } })),
    post: async <T,>(path: string, body: unknown, opts?: { idempotencyKey?: string }) =>
      json<T>(await request(path, postInit(body, opts))),
    send: (path, body, opts) => request(path, postInit(body, opts)),
  };
}

export const api = createApi((input, init) => fetch(input, init));

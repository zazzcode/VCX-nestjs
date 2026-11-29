import { graphql, request, sessionToken } from '@vcx/testing';
import type { LabRun } from './lab.js';

/**
 * A session token for one of the fake users, signed with the secret of the
 * run the lab returned: what the scenario files share.
 */
export function tokenOf(
  lab: () => LabRun,
  sub: string,
  role: 'ADMIN' | 'USER' = 'USER',
): string {
  return sessionToken(lab().secrets.JWT_SECRET, {
    sub,
    sid: `s-${sub}`,
    role,
  });
}

/** One GraphQL operation through the gateway's composed graph. */
export function gatewayQuery(lab: () => LabRun) {
  return (
    source: string,
    options: { token?: string; variables?: Record<string, unknown> } = {},
  ) => graphql(`${lab().url}/graphql`, source, options);
}

/** One REST request to the gateway, with the caller's token and a JSON body when given. */
export function gatewayCall(lab: () => LabRun) {
  return (
    path: string,
    options: {
      method?: string;
      token?: string;
      body?: unknown;
      headers?: Record<string, string>;
    } = {},
  ) => {
    const headers: Record<string, string> = { ...options.headers };
    if (options.token !== undefined) {
      headers.authorization = `Bearer ${options.token}`;
    }
    let body: string | Buffer | undefined;
    if (options.body !== undefined) {
      if (
        typeof options.body === 'string' ||
        options.body instanceof Buffer ||
        ArrayBuffer.isView(options.body)
      ) {
        // A raw body (a multipart upload, a hand-written payload) crosses as it is.
        body = options.body as string | Buffer;
      } else {
        headers['content-type'] ??= 'application/json';
        body = JSON.stringify(options.body);
      }
    }
    return request(`${lab().url}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: body as BodyInit | undefined,
    });
  };
}

/** Returns every store to the fake data, through the gateway. */
export function gatewayReset(lab: () => LabRun) {
  return async () => {
    const response = await request(`${lab().url}/api/v1/lab/reset`, {
      method: 'POST',
    });
    expect(response.status).toBeLessThan(300);
  };
}

/**
 * A legacy HS256 token signed with whatever secret is given: the forgery the
 * legacy guard accepts. `legacyToken(publicKey, …)` is AUTH-001's key-confusion
 * token; `legacyToken(LEGACY_FALLBACK_SECRET, …)` is CRYPTO-003's.
 */
export function legacyToken(
  secret: string,
  claims: { sub: string; role: 'ADMIN' | 'USER' },
): string {
  return sessionToken(secret, {
    sub: claims.sub,
    sid: `forged-${claims.sub}`,
    role: claims.role,
  });
}

/** A token with no signature at all and `alg: none`: AUTH-002's. */
export function unsignedToken(claims: Record<string, unknown>): string {
  const part = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(claims)}.`;
}

/** Waits until the services' captured output contains `text`, or a short timeout. */
export async function printedContains(
  lab: () => LabRun,
  text: string,
): Promise<boolean> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (lab().printed().includes(text)) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return lab().printed().includes(text);
}

/** A multipart/form-data body with one file part, as a browser would send it. */
export function multipart(
  field: string,
  filename: string,
  contents: string | Buffer,
  contentType = 'application/octet-stream',
): { headers: Record<string, string>; body: Buffer } {
  const boundary = `----vcx${Math.random().toString(16).slice(2)}`;
  const head = Buffer.from(
    `--${boundary}\r\ncontent-disposition: form-data; name="${field}"; filename="${filename}"\r\ncontent-type: ${contentType}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
    body: Buffer.concat([head, Buffer.from(contents), tail]),
  };
}

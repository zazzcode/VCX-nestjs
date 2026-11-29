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
    let body: string | undefined;
    if (options.body !== undefined) {
      headers['content-type'] ??= 'application/json';
      body =
        typeof options.body === 'string'
          ? options.body
          : JSON.stringify(options.body);
    }
    return request(`${lab().url}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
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

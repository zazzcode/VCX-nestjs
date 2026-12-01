import 'reflect-metadata';
import { runSecret, sessionToken } from '@vcx/testing';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { registerEdge } from '../../src/edge/edge.js';
import { standInSubgraphs } from '../subgraphs.js';

/**
 * The REST pass-through: each route carries the caller's request to the
 * service it belongs to, read back through the three stand-ins.
 */

function secrets(): void {
  process.env.JWT_SECRET = runSecret();
  process.env.INTERNAL_SERVICE_TOKEN = runSecret();
  process.env.PARTNER_ORIGINS = 'http://127.0.0.1:4021';
  process.env.REDIRECT_ORIGINS = 'http://127.0.0.1:4021';
}

async function startApp(
  imports: Parameters<typeof Test.createTestingModule>[0]['imports'],
): Promise<NestFastifyApplication> {
  const app = (
    await Test.createTestingModule({ imports }).compile()
  ).createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await registerEdge(app);
  await app.init();
  return app;
}

describe('the REST pass-through, through the stand-ins', () => {
  let app: NestFastifyApplication;
  let subgraphs: Awaited<ReturnType<typeof standInSubgraphs>>;
  let alice: string;
  let admin: string;

  beforeAll(async () => {
    secrets();
    alice = sessionToken(process.env.JWT_SECRET as string, {
      sub: 'u-alice',
      sid: 's-alice',
      role: 'USER',
    });
    admin = sessionToken(process.env.JWT_SECRET as string, {
      sub: 'u-admin',
      sid: 's-admin',
      role: 'ADMIN',
    });
    subgraphs = await standInSubgraphs();
    app = await startApp([AppModule]);
  });

  afterAll(async () => {
    await app.close();
    await subgraphs.stopAll();
  });

  const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
  const of = (service: 'accounts' | 'trading' | 'notifications') =>
    subgraphs[service].reached.at(-1);

  // accounts — one module at a time.
  test('auth: the login route carries a public post to the sessions path', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify({ email: 'alice@vcx.exchange' }),
    });

    expect(response.statusCode).toBe(201);
    const reached = of('accounts');
    expect(reached?.path).toBe('/internal/sessions');
    expect(reached?.method).toBe('POST');
    expect(reached?.protocol).toBe('2.0');
    expect(reached?.body).toEqual({ email: 'alice@vcx.exchange' });
  });

  test('auth: whoami is a public pass-through to the decoded endpoint', async () => {
    // whoami reaches /internal/sessions/decoded, which decides for itself what
    // a token is worth: the edge adds no guard of its own, so the request
    // crosses with or without a bearer header (AUTH-002 lives behind it).
    const anonymous = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/whoami',
    });
    expect(anonymous.statusCode).toBe(200);
    expect(anonymous.json().reached.path).toBe('/internal/sessions/decoded');

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/whoami',
      headers: bearer(alice),
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reached.path).toBe('/internal/sessions/decoded');
  });

  test('profile: a put crosses with its body, the caller, and the service token', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/profile',
      headers: { ...bearer(alice), 'content-type': 'application/json' },
      payload: JSON.stringify({ displayName: 'Alice' }),
    });

    expect(response.statusCode).toBe(200);
    const reached = of('accounts');
    expect(reached?.path).toBe('/internal/profile');
    expect(reached?.method).toBe('PUT');
    expect(reached?.body).toEqual({ displayName: 'Alice' });
    expect(reached?.headers.authorization).toBe(`Bearer ${alice}`);
    expect(reached?.headers['x-internal-token']).toBe(
      process.env.INTERNAL_SERVICE_TOKEN,
    );
  });

  test('profile: a cookie identifies the caller where no bearer is sent', async () => {
    const response = await app.inject({
      method: 'PATCH',
      url: '/api/v1/profile',
      headers: {
        cookie: `vcx_session=${alice}`,
        'content-type': 'application/json',
      },
      payload: JSON.stringify({ displayName: 'A' }),
    });

    expect(response.statusCode).toBe(200);
    expect(of('accounts')?.headers.cookie).toBe(`vcx_session=${alice}`);
  });

  test('documents: a body of a content type the edge does not parse crosses as it arrived', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/profile/documents',
      headers: {
        ...bearer(alice),
        'content-type': 'multipart/form-data; boundary=x',
      },
      payload:
        '--x\r\nContent-Disposition: form-data; name="file"\r\n\r\nzazzles-lab-marker\r\n--x--',
    });

    expect(response.statusCode).toBe(201);
    const reached = of('accounts');
    expect(reached?.path).toBe('/internal/documents');
    expect(String(reached?.body)).toContain('zazzles-lab-marker');
    expect(reached?.headers['content-type']).toBe(
      'multipart/form-data; boundary=x',
    );
  });

  test('users: the query crosses as written, to an administrator only', async () => {
    const forbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/users?role=USER&q=alice',
      headers: bearer(alice),
    });
    expect(forbidden.statusCode).toBe(403);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/users?role=USER&q=alice',
      headers: bearer(admin),
    });
    expect(response.statusCode).toBe(200);
    const reached = of('accounts');
    expect(reached?.path).toBe('/internal/users?role=USER&q=alice');
    expect(reached?.headers.authorization).toBe(`Bearer ${admin}`);
  });

  test('admin-users: the directory page crosses to its service path', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/directory.html',
      headers: bearer(admin),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().reached.path).toBe('/internal/admin/directory');
  });

  // trading
  test('admin: a deposit crosses to the trading service over HTTP/2', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/deposits',
      headers: { ...bearer(admin), 'content-type': 'application/json' },
      payload: JSON.stringify({ userId: 'u-alice', amount: '10.00' }),
    });

    expect(response.statusCode).toBe(201);
    const reached = of('trading');
    expect(reached?.path).toBe('/internal/admin/deposits');
    expect(reached?.protocol).toBe('2.0');
    expect(reached?.body).toEqual({ userId: 'u-alice', amount: '10.00' });
  });

  test("wallets: a withdrawal is the caller's own, over the transport trading speaks", async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/wallets/withdraw',
      headers: { ...bearer(alice), 'content-type': 'application/json' },
      payload: JSON.stringify({ amount: '1.00' }),
    });

    expect(response.statusCode).toBe(201);
    expect(of('trading')?.path).toBe('/internal/wallets/withdraw');
  });

  test('orders: a path parameter crosses into the service path', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/orders/9',
      headers: { ...bearer(alice), 'content-type': 'application/json' },
      payload: JSON.stringify({ memo: 'zazzles-lab-marker' }),
    });

    expect(response.statusCode).toBe(200);
    const reached = of('trading');
    expect(reached?.path).toBe('/internal/orders/9');
    expect(reached?.body).toEqual({ memo: 'zazzles-lab-marker' });
  });

  test('reports: the trades sheet crosses with its own content type', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/reports/trades.csv?limit=2',
      headers: bearer(alice),
    });

    expect(response.statusCode).toBe(200);
    const reached = of('trading');
    expect(reached?.path).toBe('/internal/reports/trades.csv?limit=2');
    expect(response.headers['content-type']).toContain('application/json');
  });

  // notifications
  test('webhooks: a test delivery crosses to the notifications service over HTTP/1.1', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/test',
      headers: { ...bearer(alice), 'content-type': 'application/json' },
      payload: JSON.stringify({ url: 'http://127.0.0.1:4100/hook' }),
    });

    expect(response.statusCode).toBe(201);
    const reached = of('notifications');
    expect(reached?.path).toBe('/internal/webhooks/test');
    expect(reached?.protocol).toBe('1.1');
  });

  test('alerts: an import crosses with its content, fetching nothing', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/alerts/import',
      headers: { ...bearer(alice), 'content-type': 'application/json' },
      payload: JSON.stringify([{ symbol: 'BTC-USD' }]),
    });

    expect(response.statusCode).toBe(201);
    expect(of('notifications')?.path).toBe('/internal/alerts/import');
  });

  test('announcements: a public read needs no token, and a path parameter crosses', async () => {
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/announcements',
    });
    expect(list.statusCode).toBe(200);
    expect(of('notifications')?.path).toBe('/internal/announcements');

    const page = await app.inject({
      method: 'GET',
      url: '/api/v1/announcements/3/page',
    });
    expect(page.statusCode).toBe(200);
    expect(of('notifications')?.path).toBe('/internal/announcements/3/page');

    const html = await app.inject({
      method: 'GET',
      url: '/api/v1/announcements/3.html',
    });
    expect(html.statusCode).toBe(200);
    expect(of('notifications')?.path).toBe('/internal/announcements/3/html');
  });

  test("deliveries: the caller's own deliveries, to a signed-in caller only", async () => {
    const refused = await app.inject({
      method: 'GET',
      url: '/api/v1/deliveries',
    });
    expect(refused.statusCode).toBe(401);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/deliveries',
      headers: bearer(alice),
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reached.path).toBe('/internal/deliveries');
  });

  // A header the caller sent that is not in the forwarded list does not cross.
  test('a header the edge was not asked to forward does not reach the service', async () => {
    await app.inject({
      method: 'GET',
      url: '/api/v1/deliveries',
      headers: { ...bearer(alice), 'x-request-id': 'zazzles-lab-marker' },
    });

    expect(of('notifications')?.headers['x-request-id']).toBeUndefined();
    expect(of('notifications')?.headers.authorization).toBe(`Bearer ${alice}`);
  });
});

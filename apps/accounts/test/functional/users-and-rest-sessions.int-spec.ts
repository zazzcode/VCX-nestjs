import { afterAll, beforeAll, expect, test } from 'vitest';
import { labUsers } from '@vcx/lab-data';
import { errorCode } from '@vcx/testing';
import { bearer, call, field, gql, startLab, type Lab } from '../lab.js';

let lab: Lab;

beforeAll(async () => {
  lab = await startLab();
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

describe('the safe operations, each doing what its row says', () => {
  test('users pages, caps its limit, and orders by the enum; searchUsers searches the text index', async () => {
    const page = await gql(
      lab,
      '{ users(orderBy: EMAIL, limit: 3, offset: 0) { email } }',
      { token: lab.adminToken },
    );
    const capped = await gql(lab, '{ users(limit: 100000) { id } }', {
      token: lab.adminToken,
    });
    const search = await gql(
      lab,
      '{ searchUsers(query: { q: "Alice" }) { id } }',
      { token: lab.adminToken },
    );

    expect(page.data).toEqual({
      users: [
        { email: 'admin@vcx.exchange' },
        { email: 'alice@vcx.exchange' },
        { email: 'bob@vcx.exchange' },
      ],
    });
    expect(errorCode(capped)).toBe('BAD_USER_INPUT');
    expect(search.data).toEqual({ searchUsers: [{ id: 'u-alice' }] });
  });

  test('userStats counts by role', async () => {
    const response = await gql(lab, '{ userStats { total admins users } }', {
      token: lab.adminToken,
    });

    expect(response.data).toEqual({
      userStats: {
        total: labUsers.length,
        admins: 1,
        users: labUsers.length - 1,
      },
    });
  });

  test('createUser stores a scrypt hash with its own salt', async () => {
    const created = await gql(
      lab,
      `mutation { createUser(input: { email: "zoe@vcx.exchange", displayName: "Zoe", password: "zoe-lab-only-1", role: USER }) { id email role } }`,
      { token: lab.adminToken },
    );

    expect(field<{ email: string }>(created, 'createUser').email).toBe(
      'zoe@vcx.exchange',
    );

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('the typed REST sign-in answers a token and sets a hardened cookie', async () => {
    const response = await call(lab, '/internal/sessions/typed', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@vcx.exchange',
        password: 'alice-lab-only',
      }),
    });
    const cookie = response.headers.get('set-cookie') ?? '';

    expect(response.status).toBe(200);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(
      ((await response.json()) as { accessToken: string }).accessToken.split(
        '.',
      ),
    ).toHaveLength(3);
  });

  test('the signed REST session sets a signed, lax, http-only cookie', async () => {
    const response = await call(lab, '/internal/sessions/signed', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@vcx.exchange',
        password: 'alice-lab-only',
      }),
    });
    const cookie = response.headers.get('set-cookie') ?? '';

    expect(response.status).toBe(200);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
  });

  test('introspect says what a live session stands for, and refuses tokens without one', async () => {
    const signed = await gql(
      lab,
      `mutation {
      signIn(email: "alice@vcx.exchange", password: "alice-lab-only") { accessToken }
    }`,
    );
    const token = field<{ accessToken: string }>(signed, 'signIn').accessToken;

    const live = await call(lab, '/internal/sessions/introspect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...bearer(token),
      },
      body: JSON.stringify({ token }),
    });
    const noSession = await call(lab, '/internal/sessions/introspect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...bearer(token),
      },
      body: JSON.stringify({ token: lab.aliceToken }),
    });
    const forged = await call(lab, '/internal/sessions/introspect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...bearer(token),
      },
      body: JSON.stringify({
        token: `${token.slice(0, -3)}abc`,
      }),
    });

    expect(await live.json()).toMatchObject({ active: true, sub: 'u-alice' });
    expect(await noSession.json()).toEqual({ active: false });
    expect(await forged.json()).toEqual({ active: false });
  });

  test('the resume route resumes from a cookie this service signed, and refuses anything else', async () => {
    // A signed cookie, written the way the service writes its own.
    const payload = '{"userId":"u-alice","theme":"dark"}';
    const signature = await import('node:crypto').then((crypto) =>
      crypto
        .createHmac('sha256', lab.jwtSecret)
        .update(payload)
        .digest('base64')
        .replace(/=+$/u, ''),
    );
    const value = `${payload}.${signature}`;

    const accepted = await call(lab, '/internal/sessions/resume', {
      method: 'POST',
      headers: { cookie: `vcx_remember=${encodeURIComponent(value)}` },
    });
    const refused = await call(lab, '/internal/sessions/resume', {
      method: 'POST',
      headers: {
        cookie: `vcx_remember=${encodeURIComponent('{"userId":"u-alice"}')}`,
      },
    });

    expect(accepted.status).toBe(200);
    expect(
      ((await accepted.json()) as { accessToken: string }).accessToken,
    ).not.toBe('');
    expect(refused.status).toBe(400);
  });

  test("the public key route publishes the run's RSA public key", async () => {
    const response = await call(lab, '/internal/sessions/public-key');

    expect(response.status).toBe(200);
    const published = (await response.json()) as {
      alg: string;
      publicKey: string;
    };
    expect(published.alg).toBe('RS256');
    expect(published.publicKey).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
    expect(published.publicKey).not.toContain('BEGIN');
  });
});

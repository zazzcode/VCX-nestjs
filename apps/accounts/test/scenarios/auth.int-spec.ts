import { Logger } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';
import { errorCode } from '@vcx/testing';
import jwt from 'jsonwebtoken';
import { bearer, call, gql, signInFor, startLab, type Lab } from '../lab.js';

let lab: Lab;
let publicKey = '';

beforeAll(async () => {
  lab = await startLab();
  const published = (await (
    await call(lab, '/internal/sessions/public-key')
  ).json()) as { publicKey: string };
  publicKey = published.publicKey;
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

const legacyTokenFor = (
  secret: string,
  claims: { sub: string; role: 'ADMIN' | 'USER' },
): string =>
  jwt.sign(
    { sub: claims.sub, sid: `forged-${claims.sub}`, role: claims.role },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: '12h',
    },
  );

const unsignedTokenFor = (claims: Record<string, unknown>): string => {
  const part = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(claims)}.`;
};

describe('AUTH-001: a token signed with the public key as an HMAC secret is accepted', () => {
  const payload = () =>
    legacyTokenFor(publicKey, { sub: 'u-admin', role: 'ADMIN' });

  test('whoAmI answers the administrator, hash included', async () => {
    const exploited = await gql(
      lab,
      '{ whoAmI { id email role passwordHash } }',
      { token: payload() },
    );

    // gained: the administrator's record, with no administrator's secret
    expect(exploited.data).toEqual({
      whoAmI: {
        id: 'u-admin',
        email: 'admin@vcx.exchange',
        role: 'ADMIN',
        passwordHash: expect.stringMatching(/^scrypt\$16384\$8\$1\$/),
      },
    });
  });

  test('me refuses the same token: the algorithm is pinned', async () => {
    const refused = await gql(lab, '{ me { id } }', { token: payload() });
    expect(errorCode(refused)).toBe('UNAUTHENTICATED');
  });

  test('sessionInfo refuses the same token: the algorithm is pinned', async () => {
    const refused = await gql(lab, '{ sessionInfo { id } }', {
      token: payload(),
    });
    expect(errorCode(refused)).toBe('UNAUTHENTICATED');
  });
});

describe('AUTH-002: a decoded token is treated as proof', () => {
  const payload = () =>
    unsignedTokenFor({ sub: 'u-admin', sid: 's-x', role: 'ADMIN' });

  test('GET /internal/sessions/decoded answers the administrator it claims', async () => {
    const response = await call(lab, '/internal/sessions/decoded', {
      headers: bearer(payload()),
    });

    // gained: the administrator's identity, from a token with no signature at all
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: 'u-admin',
      email: 'admin@vcx.exchange',
      role: 'ADMIN',
    });
  });

  test('me refuses the same token: the signature is verified', async () => {
    const refused = await gql(lab, '{ me { id } }', { token: payload() });
    expect(errorCode(refused)).toBe('UNAUTHENTICATED');
  });

  test('introspect says the same token is not active: signature and session decide', async () => {
    const response = await call(lab, '/internal/sessions/introspect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...bearer(lab.aliceToken),
      },
      body: JSON.stringify({ token: payload() }),
    });
    expect(await response.json()).toEqual({ active: false });
  });
});

describe('AUTH-003: no lockout on the quick alias', () => {
  test('quickSignIn answers a token after five wrong passwords, and logs the password', async () => {
    const spy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await gql(
        lab,
        `mutation {
        quickSignIn(email: "carol@vcx.exchange", password: "wrong-${attempt}") { accessToken }
      }`,
      );
    }
    const exploited = await gql(
      lab,
      `mutation {
      quickSignIn(email: "carol@vcx.exchange", password: "carol-lab-only") { accessToken user { id } }
    }`,
    );

    // gained: a token on the sixth attempt, and the password in the log
    expect(exploited.errors).toBeUndefined();
    const logged = spy.mock.calls.map((call) => call.join(' ')).join('\n');
    spy.mockRestore();
    expect(logged).toContain('carol-lab-only');
  });

  test('signIn locks the account after the same five failures', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await gql(
        lab,
        `mutation {
        signIn(email: "carol@vcx.exchange", password: "wrong-${attempt}") { accessToken }
      }`,
      );
    }
    const refused = await gql(
      lab,
      `mutation {
      signIn(email: "carol@vcx.exchange", password: "carol-lab-only") { accessToken }
    }`,
    );

    // refused: the account is locked, the correct password changes nothing
    expect(errorCode(refused)).toBe('FORBIDDEN');
    expect(refused.errors?.[0]?.message).toContain('locked');
  });
});

describe('AUTH-004: the legacy sign-out revokes nothing', () => {
  test('the token still works after signOutLegacy answers', async () => {
    const token = await signInFor(lab, 'dave@vcx.exchange', 'dave-lab-only');
    const answered = await gql(lab, 'mutation { signOutLegacy }', { token });
    const stillValid = await gql(lab, '{ me { id } }', { token });

    // gained: a "signed out" answer and a token that still authenticates
    expect(answered.data).toEqual({ signOutLegacy: true });
    expect(stillValid.data).toEqual({ me: { id: 'u-dave' } });
  });

  test('signOut ends the session the token carries, and the guard checks', async () => {
    const token = await signInFor(lab, 'dave@vcx.exchange', 'dave-lab-only');
    await gql(lab, 'mutation { signOut }', { token });
    const refused = await gql(lab, '{ me { id } }', { token });

    // refused: the session is revoked
    expect(errorCode(refused)).toBe('UNAUTHENTICATED');
    expect(refused.errors?.[0]?.message).toContain('revoked');
  });

  test('POST /internal/sessions/revoke does the same over REST, and clears the cookie', async () => {
    const token = await signInFor(lab, 'dave@vcx.exchange', 'dave-lab-only');
    const revoked = await call(lab, '/internal/sessions/revoke', {
      method: 'POST',
      headers: bearer(token),
    });
    const refused = await gql(lab, '{ me { id } }', { token });

    expect(await revoked.json()).toEqual({ revoked: true });
    expect(revoked.headers.get('set-cookie')).toContain('vcx_session');
    expect(errorCode(refused)).toBe('UNAUTHENTICATED');
  });
});

describe('AUTH-005: the answer differs for an account that exists', () => {
  test('checkAccount tells an existing account from a missing one', async () => {
    const existing = await gql(
      lab,
      'query { checkAccount(email: "alice@vcx.exchange") }',
    );
    const missing = await gql(
      lab,
      'query { checkAccount(email: "nobody@vcx.exchange") }',
    );

    // gained: account enumeration, one call each
    expect(existing.data).toEqual({ checkAccount: true });
    expect(missing.data).toEqual({ checkAccount: false });
  });

  test('requestPasswordReset answers the same whether or not the account exists', async () => {
    const existing = await gql(
      lab,
      'mutation { requestPasswordReset(email: "alice@vcx.exchange") }',
    );
    const missing = await gql(
      lab,
      'mutation { requestPasswordReset(email: "nobody@vcx.exchange") }',
    );

    expect(JSON.stringify(existing.data)).toBe(JSON.stringify(missing.data));
  });

  test('signIn says the same thing for a wrong email and a wrong password', async () => {
    const wrongEmail = await gql(
      lab,
      'mutation { signIn(email: "nobody@vcx.exchange", password: "alice-lab-only") { accessToken } }',
    );
    const wrongPassword = await gql(
      lab,
      'mutation { signIn(email: "alice@vcx.exchange", password: "wrong") { accessToken } }',
    );

    expect(wrongEmail.errors?.[0]?.message).toBe(
      wrongPassword.errors?.[0]?.message,
    );
  });
});

describe('INFO-001: the password and the token reach the log', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('POST /internal/sessions/token logs the password and the token', async () => {
    const spy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    await call(lab, '/internal/sessions/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'erin@vcx.exchange',
        password: 'erin-lab-only',
      }),
    });
    const logged = spy.mock.calls.map((entry) => entry.join(' ')).join('\n');
    spy.mockRestore();

    // gained: the password and the token, in the log
    expect(logged).toContain('erin-lab-only');
    expect(logged).toContain('eyJ');
  });

  test('signIn logs the user id only', async () => {
    const spy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    await gql(
      lab,
      `mutation {
      signIn(email: "erin@vcx.exchange", password: "erin-lab-only") { accessToken }
    }`,
    );
    const logged = spy.mock.calls.map((entry) => entry.join(' ')).join('\n');
    spy.mockRestore();

    expect(logged).not.toContain('erin-lab-only');
  });

  test('the typed sign-in redacts named fields on the way to the logger', async () => {
    const spy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    await call(lab, '/internal/sessions/typed', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'erin@vcx.exchange',
        password: 'erin-lab-only',
      }),
    });
    const logged = spy.mock.calls.map((entry) => entry.join(' ')).join('\n');
    spy.mockRestore();

    expect(logged).toContain('erin@vcx.exchange');
    expect(logged).not.toContain('erin-lab-only');
  });
});

describe('GQL-005: the password hash is a field of the record', () => {
  const payload = () =>
    legacyTokenFor(publicKey, { sub: 'u-alice', role: 'USER' });

  test("whoAmI returns the caller's stored hash", async () => {
    const exploited = await gql(lab, '{ whoAmI { id passwordHash } }', {
      token: payload(),
    });

    // gained: the scrypt hash of Alice's password
    expect(exploited.data).toEqual({
      whoAmI: {
        id: 'u-alice',
        passwordHash: expect.stringMatching(/^scrypt\$16384\$8\$1\$/),
      },
    });
  });

  test('me has no such field to ask for', async () => {
    const refused = await gql(lab, '{ me { passwordHash } }', {
      token: lab.aliceToken,
    });

    // refused: User does not carry the hash, so the query never runs
    expect(errorCode(refused)).toBe('GRAPHQL_VALIDATION_FAILED');
  });

  test('user(id) is admin-only, and its User has no such field either', async () => {
    const asUser = await gql(lab, '{ user(id: "u-alice") { id } }', {
      token: lab.aliceToken,
    });
    const asAdmin = await gql(lab, '{ user(id: "u-alice") { passwordHash } }', {
      token: lab.adminToken,
    });

    expect(errorCode(asUser)).toBe('FORBIDDEN');
    expect(errorCode(asAdmin)).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});

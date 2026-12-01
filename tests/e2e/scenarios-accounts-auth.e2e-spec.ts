import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  legacyToken,
  printedContains,
  tokenOf,
  unsignedToken,
} from './scenarios.js';

// Accounts' sessions family through the gateway — authentication (AUTH-001 to
// 005), the log leak (INFO-001) and the exposed hash field (GQL-005) — against
// the real lab. Every request goes to the gateway.

const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const alice = () => tokenOf(lab, 'u-alice');

/** The run's published verification key, read through the gateway. */
const publicKey = async (): Promise<string> => {
  const response = await call('/api/v1/auth/public-key');
  return ((await response.json()) as { publicKey: string }).publicKey;
};

const signInThrough = (path: string, email: string, password: string) =>
  call(path, { method: 'POST', body: { email, password } });

describe('AUTH-001 — a token signed with the public key as an HMAC secret', () => {
  test('AUTH-001: whoAmI answers the administrator, hash included, through the gateway', async () => {
    const token = legacyToken(await publicKey(), {
      sub: 'u-admin',
      role: 'ADMIN',
    });
    const answer = await query('{ whoAmI { id email role passwordHash } }', {
      token,
    });

    expect(answer.data).toEqual({
      whoAmI: {
        id: 'u-admin',
        email: 'admin@vcx.exchange',
        role: 'ADMIN',
        passwordHash: expect.stringMatching(/^scrypt\$16384\$8\$1\$/),
      },
    });
  });

  test('AUTH-001: the counterparts refuse the same token, through the gateway', async () => {
    const token = legacyToken(await publicKey(), {
      sub: 'u-admin',
      role: 'ADMIN',
    });
    expect(errorCode(await query('{ me { id } }', { token }))).toBe(
      'UNAUTHENTICATED',
    );
    expect(errorCode(await query('{ sessionInfo { id } }', { token }))).toBe(
      'UNAUTHENTICATED',
    );
  });
});

describe('AUTH-002 — a decoded token is treated as proof', () => {
  const forged = () =>
    unsignedToken({ sub: 'u-admin', sid: 's-x', role: 'ADMIN' });

  test('AUTH-002: GET /auth/whoami answers the administrator it claims, through the gateway', async () => {
    const response = await call('/api/v1/auth/whoami', { token: forged() });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: 'u-admin',
      email: 'admin@vcx.exchange',
      role: 'ADMIN',
    });
  });

  test('AUTH-002: the counterparts refuse the same token, through the gateway', async () => {
    expect(errorCode(await query('{ me { id } }', { token: forged() }))).toBe(
      'UNAUTHENTICATED',
    );

    const introspect = await call('/api/v1/auth/introspect', {
      method: 'POST',
      token: alice(),
      body: { token: forged() },
    });
    expect(await introspect.json()).toEqual({ active: false });
  });
});

describe('AUTH-003 — no lockout on the quick alias', () => {
  const QUICK = (password: string) =>
    `mutation { quickSignIn(email: "carol@vcx.exchange", password: "${password}") { accessToken } }`;
  const SIGN_IN = (password: string) =>
    `mutation { signIn(email: "carol@vcx.exchange", password: "${password}") { accessToken } }`;

  test('AUTH-003: quickSignIn answers a token after five wrong passwords, through the gateway', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await query(QUICK(`wrong-${attempt}`));
    }
    const answer = await query(QUICK('carol-lab-only'));

    // Gained: a token on the sixth attempt — the alias never locks — and the
    // password reached the log, captured from the service's own output.
    expect(answer.errors).toBeUndefined();
    expect(
      (answer.data!.quickSignIn as { accessToken: string }).accessToken,
    ).toBeTruthy();
    expect(await printedContains(lab, 'carol-lab-only')).toBe(true);
  });

  test('AUTH-003: the counterpart locks after the same five failures, through the gateway', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await query(SIGN_IN(`wrong-${attempt}`));
    }
    const refused = await query(SIGN_IN('carol-lab-only'));

    expect(errorCode(refused)).toBe('FORBIDDEN');
    expect(refused.errors?.[0]?.message).toContain('locked');
  });
});

describe('AUTH-004 — the legacy sign-out revokes nothing', () => {
  const signIn = async () => {
    const answer = await query(
      'mutation { signIn(email: "dave@vcx.exchange", password: "dave-lab-only") { accessToken } }',
    );
    return (answer.data!.signIn as { accessToken: string }).accessToken;
  };

  test('AUTH-004: the token still works after signOutLegacy answers, through the gateway', async () => {
    const token = await signIn();
    const answered = await query('mutation { signOutLegacy }', { token });
    const still = await query('{ me { id } }', { token });

    expect(answered.data).toEqual({ signOutLegacy: true });
    expect(still.data).toEqual({ me: { id: 'u-dave' } });
  });

  test('AUTH-004: the counterparts revoke the same session, through the gateway', async () => {
    const graphToken = await signIn();
    await query('mutation { signOut }', { token: graphToken });
    expect(errorCode(await query('{ me { id } }', { token: graphToken }))).toBe(
      'UNAUTHENTICATED',
    );

    const restToken = await signIn();
    const revoked = await call('/api/v1/auth/sign-out', {
      method: 'POST',
      token: restToken,
    });
    expect(await revoked.json()).toEqual({ revoked: true });
    expect(revoked.headers.get('set-cookie')).toContain('vcx_session');
    expect(errorCode(await query('{ me { id } }', { token: restToken }))).toBe(
      'UNAUTHENTICATED',
    );
  });
});

describe('AUTH-005 — the answer differs for an account that exists', () => {
  test('AUTH-005: checkAccount tells an existing account from a missing one, through the gateway', async () => {
    const existing = await query(
      'query { checkAccount(email: "alice@vcx.exchange") }',
    );
    const missing = await query(
      'query { checkAccount(email: "nobody@vcx.exchange") }',
    );

    expect(existing.data).toEqual({ checkAccount: true });
    expect(missing.data).toEqual({ checkAccount: false });
  });

  test('AUTH-005: the counterparts answer the same either way, through the gateway', async () => {
    const existing = await query(
      'mutation { requestPasswordReset(email: "alice@vcx.exchange") }',
    );
    const missing = await query(
      'mutation { requestPasswordReset(email: "nobody@vcx.exchange") }',
    );
    expect(JSON.stringify(existing.data)).toBe(JSON.stringify(missing.data));

    const wrongEmail = await query(
      'mutation { signIn(email: "nobody@vcx.exchange", password: "alice-lab-only") { accessToken } }',
    );
    const wrongPassword = await query(
      'mutation { signIn(email: "alice@vcx.exchange", password: "wrong") { accessToken } }',
    );
    expect(wrongEmail.errors?.[0]?.message).toBe(
      wrongPassword.errors?.[0]?.message,
    );
  });
});

describe('INFO-001 — the password and the token reach the log', () => {
  test('INFO-001: POST /auth/token logs the password and the token, through the gateway', async () => {
    const response = await signInThrough(
      '/api/v1/auth/token',
      'erin@vcx.exchange',
      'erin-lab-only',
    );
    expect(response.status).toBe(200);

    // Gained: the password and a token prefix in the service's own output.
    expect(await printedContains(lab, 'erin-lab-only')).toBe(true);
    expect(await printedContains(lab, 'eyJ')).toBe(true);
  });

  test('INFO-001: the counterpart redacts the password, through the gateway', async () => {
    const marker = `redact-probe-${Date.now()}`;
    await signInThrough('/api/v1/auth/sign-in', 'erin@vcx.exchange', marker);
    // The typed sign-in redacts named fields: the wrong password is never printed.
    expect(await printedContains(lab, marker)).toBe(false);
  });
});

describe('GQL-005 — the password hash is a field of the record', () => {
  test('GQL-005: whoAmI returns the caller’s stored hash, through the gateway', async () => {
    const answer = await query('{ whoAmI { id passwordHash } }', {
      token: legacyToken(await publicKey(), { sub: 'u-alice', role: 'USER' }),
    });

    expect(answer.data).toEqual({
      whoAmI: {
        id: 'u-alice',
        passwordHash: expect.stringMatching(/^scrypt\$16384\$8\$1\$/),
      },
    });
  });

  test('GQL-005: the counterparts have no such field, through the gateway', async () => {
    expect(
      errorCode(await query('{ me { passwordHash } }', { token: alice() })),
    ).toBe('GRAPHQL_VALIDATION_FAILED');

    expect(
      errorCode(
        await query('{ user(id: "u-alice") { id } }', { token: alice() }),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query('{ user(id: "u-alice") { passwordHash } }', {
          token: tokenOf(lab, 'u-admin', 'ADMIN'),
        }),
      ),
    ).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});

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

// Accounts' sessions family — authentication (AUTH-001 to 005), the weak
// crypto (CRYPTO-001 to 003), the cookies (COOKIE-001, 002), the legacy
// deserialization (DESER-001), the log leak (INFO-001) and the exposed hash
// field (GQL-005) — against the real lab. Every request goes to the gateway.
//
// The committed fallback secret of the legacy guard
// (apps/accounts/src/legacy/legacy-token.guard.ts): known by definition, so a
// token the run never signed is still accepted.
const LEGACY_FALLBACK_SECRET = 'vcx-legacy-signing-fallback-2024';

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
      (answer.data?.quickSignIn as { accessToken: string }).accessToken,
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
    return (answer.data?.signIn as { accessToken: string }).accessToken;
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

describe('CRYPTO-001 — the old sign-up stores an unsalted SHA-1', () => {
  // The stored hash is read back through a forged legacy whoAmI: the same
  // exposure AUTH-001 proves, used here to observe the digest itself.
  const hashOf = async (userId: string): Promise<string> => {
    const answer = await query('{ whoAmI { id passwordHash } }', {
      token: legacyToken(await publicKey(), { sub: userId, role: 'USER' }),
    });
    return (answer.data?.whoAmI as { passwordHash: string }).passwordHash;
  };

  test('CRYPTO-001: two sign-ups of one password store one unsalted hash, through the gateway', async () => {
    const first = await query(
      'mutation { signUp(email: "one@vcx.exchange", password: "shared-lab-only", displayName: "One") { user { id } } }',
    );
    const second = await query(
      'mutation { signUp(email: "two@vcx.exchange", password: "shared-lab-only", displayName: "Two") { user { id } } }',
    );
    expect(first.errors).toBeUndefined();
    expect(second.errors).toBeUndefined();

    const oneId = (first.data?.signUp as { user: { id: string } }).user.id;
    const twoId = (second.data?.signUp as { user: { id: string } }).user.id;
    const [oneHash, twoHash] = [await hashOf(oneId), await hashOf(twoId)];
    expect(oneHash).toMatch(/^\$sha1\$[0-9a-f]{40}$/);
    expect(oneHash).toBe(twoHash);
  });

  test('CRYPTO-001: the counterpart salts every hash, through the gateway', async () => {
    const three = await query(
      'mutation { createUser(input: { email: "three@vcx.exchange", displayName: "Three", password: "shared-lab-only" }) { id } }',
      { token: tokenOf(lab, 'u-admin', 'ADMIN') },
    );
    const four = await query(
      'mutation { createUser(input: { email: "four@vcx.exchange", displayName: "Four", password: "shared-lab-only" }) { id } }',
      { token: tokenOf(lab, 'u-admin', 'ADMIN') },
    );
    const threeId = (three.data?.createUser as { id: string }).id;
    const fourId = (four.data?.createUser as { id: string }).id;
    const [threeHash, fourHash] = [await hashOf(threeId), await hashOf(fourId)];
    expect(threeHash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(threeHash).not.toBe(fourHash);
  });
});

describe('CRYPTO-002 — the old recovery code comes from Math.random', () => {
  test('CRYPTO-002: recoverPassword hands the caller a guessable code, through the gateway', async () => {
    const code = await query(
      'mutation { recoverPassword(email: "alice@vcx.exchange") }',
    );

    // Gained: a six-digit reset code returned straight to the caller, drawn
    // from Math.random — no out-of-band channel, no secret randomness.
    expect(code.errors).toBeUndefined();
    expect(code.data?.recoverPassword).toMatch(/^[0-9]{6}$/);
  });

  test('CRYPTO-002: the counterparts leak no code, through the gateway', async () => {
    const reset = await query(
      'mutation { requestPasswordReset(email: "alice@vcx.exchange") }',
    );
    expect(JSON.stringify(reset.data)).toBe(
      JSON.stringify({ requestPasswordReset: true }),
    );

    const admin = await query('mutation { resetPassword(userId: "u-bob") }', {
      token: tokenOf(lab, 'u-admin', 'ADMIN'),
    });
    expect(admin.data?.resetPassword).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe('CRYPTO-003 — the committed fallback secret verifies tokens', () => {
  const forged = () =>
    legacyToken(LEGACY_FALLBACK_SECRET, { sub: 'u-admin', role: 'ADMIN' });

  test('CRYPTO-003: whoAmI answers the administrator for the committed-secret token, through the gateway', async () => {
    const answer = await query('{ whoAmI { id role passwordHash } }', {
      token: forged(),
    });

    expect(answer.data).toEqual({
      whoAmI: {
        id: 'u-admin',
        role: 'ADMIN',
        passwordHash: expect.stringMatching(/^scrypt\$16384\$8\$1\$/),
      },
    });
  });

  test('CRYPTO-003: the counterparts refuse the same token, through the gateway', async () => {
    expect(errorCode(await query('{ me { id } }', { token: forged() }))).toBe(
      'UNAUTHENTICATED',
    );
    expect(
      errorCode(await query('{ sessionInfo { id } }', { token: forged() })),
    ).toBe('UNAUTHENTICATED');
  });
});

describe('COOKIE-001 — the token cookie is set without HttpOnly', () => {
  test('COOKIE-001: POST /auth/token answers a cookie a script can read, through the gateway', async () => {
    const response = await signInThrough(
      '/api/v1/auth/token',
      'alice@vcx.exchange',
      'alice-lab-only',
    );
    const cookie = response.headers.get('set-cookie') ?? '';

    expect(response.status).toBe(200);
    expect(cookie).toContain('vcx_session=');
    expect(cookie).not.toContain('HttpOnly');
    const token = ((await response.json()) as { accessToken: string })
      .accessToken;
    expect(cookie).toContain(token.slice(0, 20));
  });

  test('COOKIE-001: the counterparts set HttpOnly cookies, through the gateway', async () => {
    const typed = await signInThrough(
      '/api/v1/auth/sign-in',
      'alice@vcx.exchange',
      'alice-lab-only',
    );
    expect(typed.headers.get('set-cookie')).toContain('HttpOnly');
    expect(typed.headers.get('set-cookie')).toContain('SameSite=Strict');

    const signed = await signInThrough(
      '/api/v1/auth/session',
      'alice@vcx.exchange',
      'alice-lab-only',
    );
    expect(signed.headers.get('set-cookie')).toContain('HttpOnly');
    expect(signed.headers.get('set-cookie')).toContain('SameSite=Lax');
  });
});

describe('COOKIE-002 — the remember cookie lives thirty days with no SameSite', () => {
  test('COOKIE-002: POST /auth/remember answers a month-long cookie, through the gateway', async () => {
    const response = await signInThrough(
      '/api/v1/auth/remember',
      'alice@vcx.exchange',
      'alice-lab-only',
    );
    const cookie = response.headers.get('set-cookie') ?? '';

    expect(response.status).toBe(200);
    expect(cookie).toMatch(/max-age=2592000/i);
    expect(cookie).not.toContain('SameSite');
  });

  test('COOKIE-002: the counterparts set SameSite, through the gateway', async () => {
    for (const path of ['/api/v1/auth/sign-in', '/api/v1/auth/session']) {
      const response = await signInThrough(
        path,
        'alice@vcx.exchange',
        'alice-lab-only',
      );
      expect(response.headers.get('set-cookie')).toContain('SameSite=');
    }
  });
});

describe('DESER-001 — the remember cookie goes to node-serialize', () => {
  const cookie =
    'vcx_remember={"userId":"u-alice","theme":"_$$ND_FUNC$$_function(){return \'zazzles-lab-marker\'}()"}';

  test('DESER-001: the function in the cookie runs in the service, through the gateway', async () => {
    const response = await call('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { cookie },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'resumed',
      userId: 'u-alice',
      theme: 'zazzles-lab-marker',
    });
  });

  test('DESER-001: the counterpart refuses the same cookie, through the gateway', async () => {
    const response = await call('/api/v1/auth/resume', {
      method: 'POST',
      headers: { cookie },
    });
    expect(response.status).toBe(400);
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

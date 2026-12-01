import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  legacyToken,
  tokenOf,
} from './scenarios.js';

// Accounts' legacy-client family through the gateway — the weak crypto
// (CRYPTO-001 to 003), the cookies (COOKIE-001, 002) and the legacy
// deserialization (DESER-001) — against the real lab. Every request goes to
// the gateway.
//
// The committed fallback secret of the legacy guard
// (apps/accounts/src/legacy/legacy-token.guard.ts): known by definition, so a
// token the run never signed is still accepted.
const LEGACY_FALLBACK_SECRET = 'vcx-legacy-signing-fallback-2024';

const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);

/** The run's published verification key, read through the gateway. */
const publicKey = async (): Promise<string> => {
  const response = await call('/api/v1/auth/public-key');
  return ((await response.json()) as { publicKey: string }).publicKey;
};

const signInThrough = (path: string, email: string, password: string) =>
  call(path, { method: 'POST', body: { email, password } });

describe('CRYPTO-001 — the old sign-up stores an unsalted SHA-1', () => {
  // The stored hash is read back through a forged legacy whoAmI: the same
  // exposure AUTH-001 proves, used here to observe the digest itself.
  const hashOf = async (userId: string): Promise<string> => {
    const answer = await query('{ whoAmI { id passwordHash } }', {
      token: legacyToken(await publicKey(), { sub: userId, role: 'USER' }),
    });
    return (answer.data!.whoAmI as { passwordHash: string }).passwordHash;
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

    const oneId = (first.data!.signUp as { user: { id: string } }).user.id;
    const twoId = (second.data!.signUp as { user: { id: string } }).user.id;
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
    const threeId = (three.data!.createUser as { id: string }).id;
    const fourId = (four.data!.createUser as { id: string }).id;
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

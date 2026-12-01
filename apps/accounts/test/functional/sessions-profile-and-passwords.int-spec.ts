import { afterAll, beforeAll, expect, test } from 'vitest';
import { errorCode } from '@vcx/testing';
import {
  call,
  field,
  gql,
  signInFor,
  startLab,
  tokenFor,
  userById,
  type Lab,
} from '../lab.js';

let lab: Lab;

beforeAll(async () => {
  lab = await startLab();
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

describe('the safe operations, each doing what its row says', () => {
  test('signIn answers a token and the caller it stands for', async () => {
    const response = await gql(
      lab,
      `mutation {
      signIn(email: "alice@vcx.exchange", password: "alice-lab-only") {
        accessToken user { id email role }
      }
    }`,
    );

    expect(response.errors).toBeUndefined();
    const payload = field<{ accessToken: string; user: { id: string } }>(
      response,
      'signIn',
    );
    expect(payload.accessToken.split('.')).toHaveLength(3);
    expect(payload.user.id).toBe('u-alice');
  });

  test('signIn answers the same message for a wrong email and a wrong password', async () => {
    const wrongEmail = await gql(
      lab,
      `mutation {
      signIn(email: "nobody@vcx.exchange", password: "alice-lab-only") { accessToken }
    }`,
    );
    const wrongPassword = await gql(
      lab,
      `mutation {
      signIn(email: "alice@vcx.exchange", password: "not-the-password") { accessToken }
    }`,
    );

    expect(errorCode(wrongEmail)).toBe('UNAUTHENTICATED');
    expect(wrongEmail.errors?.[0]?.message).toBe(
      wrongPassword.errors?.[0]?.message,
    );
  });

  test('signIn locks the account after five failures', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await gql(
        lab,
        `mutation {
        signIn(email: "carol@vcx.exchange", password: "wrong-${attempt}") { accessToken }
      }`,
      );
    }
    const locked = await gql(
      lab,
      `mutation {
      signIn(email: "carol@vcx.exchange", password: "carol-lab-only") { accessToken }
    }`,
    );

    expect(errorCode(locked)).toBe('FORBIDDEN');
    expect(locked.errors?.[0]?.message).toContain('locked');
    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('me answers the caller, from a verified token', async () => {
    const response = await gql(
      lab,
      '{ me { id email displayName role preferences } }',
      { token: lab.aliceToken },
    );

    expect(response.data).toEqual({
      me: {
        id: 'u-alice',
        email: 'alice@vcx.exchange',
        displayName: 'Alice',
        role: 'USER',
        preferences: {
          theme: 'dark',
          language: 'en',
          currency: 'USD',
          marketingEmails: 'false',
        },
      },
    });
  });

  test("sessionInfo and sessions answer the caller's own sessions, and signOut ends the one it carries", async () => {
    const token = await signInFor(lab, 'dave@vcx.exchange', 'dave-lab-only');

    const info = await gql(
      lab,
      '{ sessionInfo { userId } sessions { userId } }',
      {
        token,
      },
    );
    expect(info.data).toEqual({
      sessionInfo: { userId: 'u-dave' },
      sessions: [{ userId: 'u-dave' }],
    });

    await gql(lab, 'mutation { signOut }', { token });
    const after = await gql(lab, '{ me { id } }', { token });
    expect(errorCode(after)).toBe('UNAUTHENTICATED');
    expect(after.errors?.[0]?.message).toContain('revoked');
  });

  test('updateProfile changes the typed fields only, and refuses a name outside the pattern', async () => {
    const updated = await gql(
      lab,
      `mutation { updateProfile(input: { displayName: "Alice Two" }) { displayName } }`,
      { token: lab.aliceToken },
    );
    const refused = await gql(
      lab,
      `mutation { updateProfile(input: { displayName: "Alice <script>" }) { displayName } }`,
      { token: lab.aliceToken },
    );

    expect(updated.data).toEqual({
      updateProfile: { displayName: 'Alice Two' },
    });
    expect(errorCode(refused)).toBe('BAD_USER_INPUT');

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('updatePreferences, setPreference and importSettings write the allowlisted keys only', async () => {
    const viaInput = await gql(
      lab,
      `mutation { updatePreferences(input: { theme: "light" }) { preferences } }`,
      { token: lab.aliceToken },
    );
    const viaEnum = await gql(
      lab,
      `mutation { setPreference(name: CURRENCY, value: "EUR") { preferences } }`,
      { token: lab.aliceToken },
    );
    const viaPath = await gql(
      lab,
      `mutation { setPreferencePath(path: "language", value: "fr") { preferences } }`,
      { token: lab.aliceToken },
    );
    const viaImport = await gql(
      lab,
      `mutation { importSettings(settings: "{\\"marketingEmails\\": \\"true\\"}") { preferences } }`,
      { token: lab.aliceToken },
    );
    const refused = await gql(
      lab,
      `mutation { importSettings(settings: "{\\"role\\": \\"ADMIN\\"}") { preferences } }`,
      { token: lab.aliceToken },
    );

    expect(viaInput.data).toEqual({
      updatePreferences: {
        preferences: {
          theme: 'light',
          language: 'en',
          currency: 'USD',
          marketingEmails: 'false',
        },
      },
    });
    expect(viaEnum.data).toEqual({
      setPreference: {
        preferences: {
          theme: 'light',
          language: 'en',
          currency: 'EUR',
          marketingEmails: 'false',
        },
      },
    });
    expect(viaPath.data).toEqual({
      setPreferencePath: {
        preferences: {
          theme: 'light',
          language: 'fr',
          currency: 'EUR',
          marketingEmails: 'false',
        },
      },
    });
    expect(viaImport.errors).toBeUndefined();
    expect(viaImport.data).toEqual({
      importSettings: {
        preferences: {
          theme: 'light',
          language: 'fr',
          currency: 'EUR',
          marketingEmails: 'true',
        },
      },
    });
    expect(errorCode(refused)).toBe('BAD_USER_INPUT');

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('changePassword verifies the current password, and the new one signs in', async () => {
    const changed = await gql(
      lab,
      `mutation { changePassword(currentPassword: "erin-lab-only", newPassword: "erin-new-lab-only") }`,
      { token: tokenFor(lab.jwtSecret, userById('u-erin')) },
    );
    const reSigned = await gql(
      lab,
      `mutation {
      signIn(email: "erin@vcx.exchange", password: "erin-new-lab-only") { user { id } }
    }`,
    );

    expect(changed.data).toEqual({ changePassword: true });
    expect(field<{ user: { id: string } }>(reSigned, 'signIn').user.id).toBe(
      'u-erin',
    );

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('requestPasswordReset answers the same for an account that exists and one that does not', async () => {
    const existing = await gql(
      lab,
      'mutation { requestPasswordReset(email: "alice@vcx.exchange") }',
    );
    const missing = await gql(
      lab,
      'mutation { requestPasswordReset(email: "nobody@vcx.exchange") }',
    );

    expect(existing.data).toEqual({ requestPasswordReset: true });
    expect(missing.data).toEqual({ requestPasswordReset: true });
  });

  test('resetPassword hands the administrator a working password from crypto randomness', async () => {
    const password = (await gql(
      lab,
      'mutation { resetPassword(userId: "u-bob") }',
      { token: lab.adminToken },
    )) as { data?: { resetPassword?: string } };

    expect(password.data?.resetPassword).toMatch(/^[0-9a-f]{32}$/);
    const reSigned = await gql(
      lab,
      `mutation ($password: String!) {
      signIn(email: "bob@vcx.exchange", password: $password) { user { id } }
    }`,
      { variables: { password: password.data?.resetPassword } },
    );
    expect(field<{ user: { id: string } }>(reSigned, 'signIn').user.id).toBe(
      'u-bob',
    );

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('setAvatarUrl stores the URL', async () => {
    const response = await gql(
      lab,
      `mutation { setAvatarUrl(url: "https://avatars.vcx.exchange/alice.png") { avatarUrl } }`,
      { token: lab.aliceToken },
    );

    expect(response.data).toEqual({
      setAvatarUrl: {
        avatarUrl: 'https://avatars.vcx.exchange/alice.png',
      },
    });

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });
});

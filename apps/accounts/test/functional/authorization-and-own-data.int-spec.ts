import { afterAll, beforeAll, expect, test } from 'vitest';
import { errorCode } from '@vcx/testing';
import { bearer, call, field, gql, startLab, type Lab } from '../lab.js';

let lab: Lab;

beforeAll(async () => {
  lab = await startLab();
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

describe('authorization: every admin operation refuses a user', () => {
  const adminOperations: [string, string][] = [
    ['user(id: "u-bob") { id }', '{ user(id: "u-bob") { id } }'],
    ['users { id }', '{ users { id } }'],
    ['searchUsers', '{ searchUsers(query: { q: "Alice" }) { id } }'],
    ['userStats', '{ userStats { total } }'],
    [
      'createUser',
      'mutation { createUser(input: { email: "x@vcx.exchange", displayName: "X", password: "x-lab-only-1" }) { id } }',
    ],
    ['resetPassword', 'mutation { resetPassword(userId: "u-bob") }'],
  ];

  for (const [name, source] of adminOperations) {
    test(`${name} refuses a user`, async () => {
      const response = await gql(lab, source, { token: lab.aliceToken });
      expect(errorCode(response)).toBe('FORBIDDEN');
    });
  }

  test('the internal REST admin routes refuse a user', async () => {
    for (const path of [
      '/internal/users',
      '/internal/users/search?q=Alice',
      '/internal/admin/users',
      '/internal/admin/directory',
    ]) {
      expect(
        (await call(lab, path, { headers: bearer(lab.aliceToken) })).status,
      ).toBe(403);
    }
    expect(
      (
        await call(lab, '/internal/admin/users', {
          method: 'POST',
          headers: {
            ...bearer(lab.aliceToken),
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            email: 'y@vcx.exchange',
            displayName: 'Y',
            password: 'y-lab-only-1',
          }),
        })
      ).status,
    ).toBe(403);
  });
});

describe('own data: the operations that read by identifier answer only their own', () => {
  test('documents answer their owner only', async () => {
    const stranger = await call(lab, '/internal/documents/d-alice-avatar', {
      headers: bearer(lab.bobToken),
    });
    const strangerByName = await call(
      lab,
      '/internal/documents/by-name/avatar.png',
      { headers: bearer(lab.bobToken) },
    );

    expect(stranger.status).toBe(404);
    expect(strangerByName.status).toBe(404);
  });

  test("deleteSession ends only the caller's own session", async () => {
    const signed = await gql(
      lab,
      `mutation {
      signIn(email: "bob@vcx.exchange", password: "bob-lab-only") { accessToken }
    }`,
    );
    const bobToken = field<{ accessToken: string }>(
      signed,
      'signIn',
    ).accessToken;

    const someoneElses = await gql(
      lab,
      'mutation { deleteSession(id: "s-u-alice") }',
      { token: bobToken },
    );

    expect(someoneElses.data).toEqual({ deleteSession: false });
  });

  test('reset returns every document to the fake data, including what an exploit changed', async () => {
    await call(lab, '/internal/profile', {
      method: 'PUT',
      headers: {
        ...bearer(lab.aliceToken),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ displayName: 'Changed By A Test' }),
    });
    const reset = await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });

    expect(reset.status).toBe(200);
    const me = await gql(lab, '{ me { displayName } }', {
      token: lab.aliceToken,
    });
    expect(me.data).toEqual({ me: { displayName: 'Alice' } });
  });
});

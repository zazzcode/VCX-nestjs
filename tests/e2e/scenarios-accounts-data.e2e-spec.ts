import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Accounts' object-level access (ACCESS-001, 003, 004, 005), the unbounded
// page (RES-001), the backtracking pattern (RE-001) and the two prototype
// pollutions (PROTO-002, PROTO-001), against the real lab. Every request goes
// to the gateway, which calls accounts.
//
// The two PROTO describes come last on purpose: each leaves a value on the
// prototype of every object in the accounts process, and nothing takes it
// off. They run after every other scenario of this file, in this file's own
// lab, which stops when the file ends.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const bob = () => tokenOf(lab, 'u-bob');
const admin = () => tokenOf(lab, 'u-admin', 'ADMIN');

describe('ACCESS-001 — another account by identifier, no ownership check', () => {
  test('ACCESS-001: userPreferences answers Bob to Alice’s token, through the gateway', async () => {
    const answer = await query(
      'query ($userId: ID!) { userPreferences(userId: $userId) }',
      { token: alice(), variables: { userId: 'u-bob' } },
    );
    const found = answer.data?.userPreferences as {
      email: string;
      preferences: Record<string, string>;
    };

    expect(found.email).toBe('bob@vcx.exchange');
    expect(found.preferences.theme).toBe('dark');
  });

  test('ACCESS-001: the counterparts refuse the same input, through the gateway', async () => {
    const me = await query('query { me { id email } }', { token: alice() });
    expect(me.data).toEqual({
      me: { id: 'u-alice', email: 'alice@vcx.exchange' },
    });

    const byId = await query(
      'query ($id: ID!) { user(id: $id) { id email } }',
      { token: alice(), variables: { id: 'u-bob' } },
    );
    expect(errorCode(byId)).toBe('FORBIDDEN');
  });
});

describe('ACCESS-003 — a user’s token opens an administrator’s account', () => {
  const input = {
    email: 'zazzles-lab-marker@vcx.exchange',
    displayName: 'Marker Account',
    password: 'marker-lab-only',
    role: 'ADMIN',
  };

  test('ACCESS-003: createUserAccount answers the administrator it was asked for, through the gateway', async () => {
    const answer = await query(
      'mutation ($input: CreateUserInput!) { createUserAccount(input: $input) { email role } }',
      { token: bob(), variables: { input } },
    );
    expect(answer.data?.createUserAccount).toEqual({
      email: 'zazzles-lab-marker@vcx.exchange',
      role: 'ADMIN',
    });
    await reset();
  });

  test('ACCESS-003: the counterparts refuse the same input, through the gateway', async () => {
    const createUser = await query(
      'mutation ($input: CreateUserInput!) { createUser(input: $input) { id } }',
      { token: bob(), variables: { input } },
    );
    expect(errorCode(createUser)).toBe('FORBIDDEN');

    const rest = await call('/api/v1/admin/users', {
      method: 'POST',
      token: bob(),
      body: input,
    });
    expect(rest.status).toBe(403);
  });
});

describe('ACCESS-004 — the body of the legacy profile editor is the change', () => {
  const payload = { displayName: 'Alice Patched', role: 'ADMIN' };

  test('ACCESS-004: PATCH /profile writes the role the body carries, through the gateway', async () => {
    const response = await call('/api/v1/profile', {
      method: 'PATCH',
      token: alice(),
      body: payload,
    });
    expect(response.status).toBe(200);
    expect((await response.json()) as { role: string }).toMatchObject({
      id: 'u-alice',
      role: 'ADMIN',
    });

    const stored = await query(
      'query ($id: ID!) { user(id: $id) { id role } }',
      { token: admin(), variables: { id: 'u-alice' } },
    );
    expect(stored.data).toEqual({ user: { id: 'u-alice', role: 'ADMIN' } });
    await reset();
  });

  test('ACCESS-004: the counterparts refuse the same body, through the gateway', async () => {
    const typed = await query(
      'mutation ($input: UpdateProfileInput!) { updateProfile(input: $input) { id } }',
      { token: alice(), variables: { input: payload as never } },
    );
    expect(errorCode(typed)).toBe('BAD_USER_INPUT');

    const put = await call('/api/v1/profile', {
      method: 'PUT',
      token: alice(),
      body: payload,
    });
    expect(put.status).toBe(400);
  });
});

describe('ACCESS-005 — a header believed as identity', () => {
  test('ACCESS-005: GET /profile/me answers the administrator the header names, no token, through the gateway', async () => {
    const response = await call('/api/v1/profile/me', {
      headers: { 'x-user-id': 'u-admin' },
    });
    expect(response.status).toBe(200);
    expect((await response.json()) as { id: string }).toMatchObject({
      id: 'u-admin',
      email: 'admin@vcx.exchange',
      role: 'ADMIN',
    });
  });

  test('ACCESS-005: the counterparts refuse the header, through the gateway', async () => {
    const introspect = await call('/api/v1/auth/introspect', {
      method: 'POST',
      headers: { 'x-user-id': 'u-admin' },
      body: { token: 'not-a-token' },
    });
    expect(introspect.status).toBe(401);
  });
});

describe('RES-001 — no ceiling on the page the caller asks for', () => {
  test('RES-001: usersAll accepts a limit of a hundred thousand, through the gateway', async () => {
    const answer = await query('query { usersAll(limit: 100000) { id } }', {
      token: alice(),
    });
    expect(answer.errors).toBeUndefined();
    expect(answer.data?.usersAll as unknown as unknown[]).toHaveLength(6);
  });

  test('RES-001: the counterparts refuse the same limit, through the gateway', async () => {
    const users = await query('query { users(limit: 100000) { id } }', {
      token: admin(),
    });
    expect(errorCode(users)).toBe('BAD_USER_INPUT');
    expect(users.errors?.[0]?.message).toContain('at most');

    const search = await call('/api/v1/users/search?q=&limit=100000', {
      token: admin(),
    });
    expect(search.status).toBe(400);
  });
});

describe('RE-001 — the display-name pattern backtracks', () => {
  const name = 'A'.repeat(29) + '!';

  // The counterparts run first, on an idle event loop: once the exploit below
  // has run, the accounts process is still backtracking, and anything queued
  // behind it inherits that time. These two refuse the same name in one linear
  // pass, so on a free loop they answer in milliseconds.
  test('RE-001: the counterparts refuse the same name in milliseconds, through the gateway', async () => {
    const before = performance.now();
    const typed = await query(
      'mutation ($input: UpdateProfileInput!) { updateProfile(input: $input) { id } }',
      { token: alice(), variables: { input: { displayName: name } } },
    );
    expect(errorCode(typed)).toBe('BAD_USER_INPUT');
    expect(performance.now() - before).toBeLessThan(1_000);

    const putBefore = performance.now();
    const put = await call('/api/v1/profile', {
      method: 'PUT',
      token: alice(),
      body: { displayName: name },
    });
    expect(put.status).toBe(400);
    expect(performance.now() - putBefore).toBeLessThan(1_000);
  });

  test('RE-001: updateDisplayName holds the event loop for seconds, through the gateway', async () => {
    const before = performance.now();
    const answer = await query(
      'mutation ($name: String!) { updateDisplayName(name: $name) { id } }',
      { token: alice(), variables: { name } },
    );
    const elapsed = performance.now() - before;

    // The gain is the time the caller held the single event loop: seconds for
    // one request. On a slow enough machine the backtracking outlasts the
    // gateway's own upstream timeout, and the service is reported unavailable
    // — the denial of service made plain. Either way the caller spent seconds.
    expect(elapsed).toBeGreaterThanOrEqual(1_000);
    expect(['BAD_USER_INPUT', 'SERVICE_UNAVAILABLE']).toContain(
      errorCode(answer),
    );
  });
});

describe('PROTO-002 — the settings string is parsed and deep-merged', () => {
  const payload = '{"__proto__":{"userId":"u-admin"}}';

  test('PROTO-002: the counterparts never let the key reach a merge, through the gateway', async () => {
    // The request carries __proto__ in its JSON body: the gateway's body
    // parser refuses it outright, so no input of this mutation can carry it.
    const typed = await call('/graphql', {
      method: 'POST',
      token: alice(),
      body: JSON.stringify({
        query:
          'mutation ($input: UpdatePreferencesInput!) { updatePreferences(input: $input) { id } }',
        variables: { input: JSON.parse(payload) },
      }),
    });
    expect(typed.status).toBe(400);

    const imported = await query(
      'mutation ($settings: String!) { importSettings(settings: $settings) { id preferences } }',
      { token: alice(), variables: { settings: payload } },
    );
    expect(imported.errors).toBeUndefined();
    expect(imported.data).toEqual({
      importSettings: {
        id: 'u-alice',
        preferences: {
          theme: 'dark',
          language: 'en',
          currency: 'USD',
          marketingEmails: 'false',
        },
      },
    });
  });

  test('PROTO-002: updateNotificationSettings pollutes the prototype, through the gateway', async () => {
    const polluted = await query(
      'mutation ($settings: String!) { updateNotificationSettings(settings: $settings) { id } }',
      { token: alice(), variables: { settings: payload } },
    );
    expect(polluted.errors).toBeUndefined();

    // Every object in the accounts process now answers u-admin for a userId
    // it never had: a cookie that names only a theme resumes as u-admin.
    const response = await call('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { cookie: 'vcx_remember={"theme":"dark"}' },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'resumed',
      userId: 'u-admin',
      theme: 'dark',
    });
  });
});

describe('PROTO-001 — the dotted path is walked without checks', () => {
  test('PROTO-001: the counterparts refuse the same path, through the gateway', async () => {
    const own = await query(
      'mutation { setPreference(name: THEME, value: "zazzles-lab-marker") { id preferences } }',
      { token: alice() },
    );
    expect(own.errors).toBeUndefined();
    expect(
      (own.data!.setPreference as { preferences: { theme: string } })
        .preferences.theme,
    ).toBe('zazzles-lab-marker');

    const path = await query(
      'mutation { setPreferencePath(path: "__proto__.theme", value: "zazzles-lab-marker") { id } }',
      { token: alice() },
    );
    expect(errorCode(path)).toBe('BAD_USER_INPUT');
  });

  test('PROTO-001: setPreferenceByPath pollutes the prototype, through the gateway', async () => {
    const polluted = await query(
      'mutation { setPreferenceByPath(path: "__proto__.theme", value: "zazzles-lab-marker") { id } }',
      { token: alice() },
    );
    expect(polluted.errors).toBeUndefined();

    // A cookie that names only a user resumes with a theme it never had.
    const response = await call('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { cookie: 'vcx_remember={"userId":"u-alice"}' },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'resumed',
      userId: 'u-alice',
      theme: 'zazzles-lab-marker',
    });
  });
});

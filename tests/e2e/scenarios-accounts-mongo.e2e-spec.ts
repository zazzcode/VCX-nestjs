import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Accounts' NoSQL family (MONGO-001 to 006), against the real lab. Every
// request goes to the gateway, which calls accounts: one payload per scenario,
// sent to the vulnerable operation and to each protected counterpart.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const admin = () => tokenOf(lab, 'u-admin', 'ADMIN');

describe('MONGO-001 — the request body is the query filter', () => {
  const payload = { email: { $ne: null }, password: { $ne: null } };

  test('MONGO-001: the operator body signs in the first account with no password, through the gateway', async () => {
    const response = await call('/api/v1/auth/login', {
      method: 'POST',
      body: payload,
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      accessToken: string;
      user: { id: string; role: string };
    };
    expect(body.user).toMatchObject({ id: 'u-admin', role: 'ADMIN' });
    expect(body.accessToken.split('.')).toHaveLength(3);
  });

  test('MONGO-001: the counterparts refuse the same body, through the gateway', async () => {
    const signIn = await query(
      'mutation ($email: String!, $password: String!) { signIn(email: $email, password: $password) { accessToken } }',
      { variables: payload as never },
    );
    expect(errorCode(signIn)).toBe('BAD_USER_INPUT');

    const typed = await call('/api/v1/auth/sign-in', {
      method: 'POST',
      body: payload,
    });
    expect(typed.status).toBe(400);
  });
});

describe('MONGO-002 — a JSON filter forwarded to find', () => {
  const FILTER = { role: { $ne: 'USER' } };

  test('MONGO-002: findUsers answers the admins, hash included, through the gateway', async () => {
    const answer = await query(
      'query ($filter: JSON) { findUsers(filter: $filter) }',
      {
        token: alice(),
        variables: { filter: FILTER },
      },
    );
    const found = answer.data?.findUsers as unknown as {
      email: string;
      passwordHash: string;
    }[];

    expect(found.map((user) => user.email)).toEqual(['admin@vcx.exchange']);
    expect(found[0].passwordHash).toMatch(/^scrypt\$/);
  });

  test('MONGO-002: the counterparts refuse the operator, through the gateway', async () => {
    const users = await query(
      'query ($role: Role) { users(role: $role) { id } }',
      {
        token: admin(),
        variables: { role: FILTER.role as never },
      },
    );
    expect(errorCode(users)).toBe('BAD_USER_INPUT');

    const search = await query(
      'query ($query: UserSearchInput!) { searchUsers(query: $query) { id } }',
      { token: admin(), variables: { query: FILTER } },
    );
    expect(errorCode(search)).toBe('BAD_USER_INPUT');
  });
});

describe('MONGO-003 — the bracketed query string is the filter', () => {
  test('MONGO-003: GET /users/filter answers an operator as a filter, through the gateway', async () => {
    const response = await call(
      '/api/v1/users/filter?filter%5Brole%5D%5B%24ne%5D=USER',
      { token: admin() },
    );
    const found = (await response.json()) as {
      email: string;
      passwordHash: string;
    }[];

    expect(found.map((user) => user.email)).toEqual(['admin@vcx.exchange']);
    expect(found[0].passwordHash).toMatch(/^scrypt\$/);
  });

  test('MONGO-003: the counterparts refuse the same operator, through the gateway', async () => {
    const flat = await call('/api/v1/users?role[$ne]=USER', { token: admin() });
    expect(flat.status).toBe(400);

    const search = await call('/api/v1/users/search?role[$ne]=USER', {
      token: admin(),
    });
    expect(search.status).toBe(400);
  });
});

describe('MONGO-004 — text interpolated into $regex', () => {
  test('MONGO-004: findUsersByName answers every user for the pattern ".*", through the gateway', async () => {
    const answer = await query('query { findUsersByName(q: ".*") { id } }', {
      token: alice(),
    });
    expect(answer.data?.findUsersByName as unknown as unknown[]).toHaveLength(
      6,
    );
  });

  test('MONGO-004: the counterparts treat ".*" as a literal name, through the gateway', async () => {
    const users = await query('query { users(q: ".*") { id } }', {
      token: admin(),
    });
    expect(users.data).toEqual({ users: [] });

    const search = await query(
      'query { searchUsers(query: { q: ".*" }) { id } }',
      { token: admin() },
    );
    expect(search.data).toEqual({ searchUsers: [] });
  });
});

describe('MONGO-005 — the caller names the sort and the projection', () => {
  test('MONGO-005: findUsers projects the password hashes out of the store, through the gateway', async () => {
    const answer = await query(
      'query ($fields: JSON) { findUsers(fields: $fields, sortBy: "passwordHash") }',
      {
        token: alice(),
        variables: { fields: { email: 1, passwordHash: 1, _id: 0 } },
      },
    );
    const found = answer.data?.findUsers as unknown as {
      passwordHash: string;
      _id?: unknown;
    }[];

    expect(found).toHaveLength(6);
    for (const user of found) {
      expect(user.passwordHash).toMatch(/^scrypt\$/);
    }
    expect(found[0]._id).toBeUndefined();
    const hashes = found.map((user) => user.passwordHash);
    expect(hashes).toEqual([...hashes].sort());
  });

  test('MONGO-005: the counterparts have no caller-named sort, through the gateway', async () => {
    const byEnum = await query(
      'query { users(orderBy: PASSWORD_HASH) { id } }',
      {
        token: admin(),
      },
    );
    expect(errorCode(byEnum)).toBe('GRAPHQL_VALIDATION_FAILED');

    const search = await query(
      'query { searchUsers(query: { q: "Alice" }, limit: 50) { id email } }',
      { token: admin() },
    );
    expect(search.data).toEqual({
      searchUsers: [{ id: 'u-alice', email: 'alice@vcx.exchange' }],
    });
  });
});

describe('MONGO-006 — the preferences document is the $set', () => {
  const payload = { role: 'ADMIN' };

  test('MONGO-006: updatePreferencesAll writes the role the document carries, through the gateway', async () => {
    const answer = await query(
      'mutation ($prefs: JSON!) { updatePreferencesAll(prefs: $prefs) { id role } }',
      { token: tokenOf(lab, 'u-bob'), variables: { prefs: payload } },
    );
    expect(answer.data).toEqual({
      updatePreferencesAll: { id: 'u-bob', role: 'ADMIN' },
    });
    await reset();
  });

  test('MONGO-006: the counterparts refuse the same document, through the gateway', async () => {
    const typed = await query(
      'mutation ($prefs: UpdatePreferencesInput!) { updatePreferences(input: $prefs) { id } }',
      { token: tokenOf(lab, 'u-bob'), variables: { prefs: payload as never } },
    );
    expect(errorCode(typed)).toBe('BAD_USER_INPUT');

    const byEnum = await query(
      'mutation { setPreference(name: ROLE, value: "ADMIN") { id } }',
      { token: tokenOf(lab, 'u-bob') },
    );
    expect(errorCode(byEnum)).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});

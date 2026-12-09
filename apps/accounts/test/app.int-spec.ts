import { FastifyAdapter } from '@nestjs/platform-fastify';
import { administrator, labStart, labUsers } from '@vcx/lab-data';
import {
  graphql,
  request,
  runSecret,
  sessionToken,
  startService,
  type ServiceHandle,
} from '@vcx/testing';
import { readFileSync } from 'node:fs';
import { AppModule } from '../src/app.module.js';
import { Role } from '../src/users/user.model.js';

// The service is started with the adapter it uses, on its own port, with a store it starts itself.
const JWT_SECRET = runSecret();
const SERVICE_TOKEN = runSecret();

let service: ServiceHandle;

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.INTERNAL_SERVICE_TOKEN = SERVICE_TOKEN;
  service = await startService({
    module: AppModule,
    adapter: () => new FastifyAdapter({ http2: true }),
    port: 3101,
  });
}, 300_000);

// Stops the service, and fails when a mongod process or a temporary directory it created remains.
afterAll(async () => {
  await service?.stop();
});

type LabUser = (typeof labUsers)[number];

const tokenOf = (user: LabUser): string =>
  sessionToken(JWT_SECRET, {
    sub: user.id,
    sid: `s-${user.id}`,
    role: user.role,
  });
const authorization = (token: string) => ({ authorization: `Bearer ${token}` });
const query = (
  source: string,
  options: { token?: string; variables?: Record<string, unknown> } = {},
) => graphql(`${service.url}/graphql`, source, options);

describe('the accounts service, started alone', () => {
  const alice = labUsers.find((user) => user.id === 'u-alice') as LabUser;

  test('says it is up, with its store connected', async () => {
    const response = await request(`${service.url}/internal/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'ok',
      service: 'accounts',
      store: { engine: 'mongodb', connected: true },
    });
  });

  test('speaks HTTP/2 cleartext on its listener, and nothing else', async () => {
    await expect(fetch(`${service.url}/internal/health`)).rejects.toThrow();

    expect((await request(`${service.url}/internal/health`)).status).toBe(200);
    expect(service.receivedHttpVersions().at(-1)).toBe('2.0');
  });

  test('answers an administrator with the user asked for', async () => {
    const response = await query(
      '{ user(id: "u-alice") { id email displayName role createdAt } }',
      {
        token: tokenOf(administrator),
      },
    );

    expect(response).toEqual({
      data: {
        user: {
          id: 'u-alice',
          email: 'alice@vcx.exchange',
          displayName: 'Alice',
          role: Role.USER,
          createdAt: labStart.toISOString(),
        },
      },
    });
  });

  test('resolves a user by key for the gateway, which is how another service reaches one', async () => {
    const response = await query(
      'query($representations: [_Any!]!) { _entities(representations: $representations) { ... on User { id email } } }',
      {
        token: tokenOf(alice),
        variables: { representations: [{ __typename: 'User', id: 'u-bob' }] },
      },
    );

    expect(response.data).toEqual({
      _entities: [{ id: 'u-bob', email: 'bob@vcx.exchange' }],
    });
  });

  test('lists the six users for an administrator, over internal REST', async () => {
    const response = await request(`${service.url}/internal/users`, {
      headers: authorization(tokenOf(administrator)),
    });

    expect(response.status).toBe(200);
    expect(
      ((await response.json()) as { id: string }[])
        .map((user) => user.id)
        .sort(),
    ).toEqual(labUsers.map((user) => user.id).sort());
  });

  // What the gateway composes from: an entity with a key, and the scalars every subgraph defines the same way.
  test('generates a federation schema with a key on the user and the shared scalars', () => {
    const schema = readFileSync(
      new URL('../schema.gql', import.meta.url),
      'utf8',
    );

    expect(schema).toContain('type User @key(fields: "id")');
    for (const scalar of ['Decimal', 'DateTime', 'JSON']) {
      expect(schema).toContain(`scalar ${scalar}`);
    }
  });
});

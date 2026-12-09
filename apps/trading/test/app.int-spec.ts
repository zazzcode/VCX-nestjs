import { FastifyAdapter } from '@nestjs/platform-fastify';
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

// The service is started with the adapter it uses, on its own port, with a store it starts itself.
// The first start on a machine downloads MySQL first.
const JWT_SECRET = runSecret();
const SERVICE_TOKEN = runSecret();

let service: ServiceHandle;

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.INTERNAL_SERVICE_TOKEN = SERVICE_TOKEN;
  service = await startService({
    module: AppModule,
    adapter: () => new FastifyAdapter({ http2: true }),
    port: 3102,
  });
}, 300_000);

// Stops the service, and fails when a mysqld process or a temporary directory it created remains.
afterAll(async () => {
  await service?.stop();
});

const tokenOf = (sub: string, role: 'ADMIN' | 'USER' = 'USER'): string =>
  sessionToken(JWT_SECRET, { sub, sid: `s-${sub}`, role });
const query = (
  source: string,
  options: {
    token?: string;
    variables?: Record<string, unknown>;
    headers?: Record<string, string>;
  } = {},
) => graphql(`${service.url}/graphql`, source, options);

// The gateway resolves entities by key, presenting the service token on the call: this subgraph answers its
// federation queries to that token and to nobody else. A test that sends `_entities` plays the gateway, and presents it too.
const AS_THE_GATEWAY = { 'x-internal-token': SERVICE_TOKEN };
const ENTITIES =
  'query($representations: [_Any!]!) { _entities(representations: $representations) { ... on Order { id userId symbol } ... on User { id orders { id userId } } } }';
const entities = (token: string, representations: Record<string, unknown>[]) =>
  query(ENTITIES, {
    token,
    variables: { representations },
    headers: AS_THE_GATEWAY,
  });

describe('the trading service, started alone', () => {
  test('says it is up, with its store connected', async () => {
    const response = await request(`${service.url}/internal/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'ok',
      service: 'trading',
      store: { engine: 'mysql', connected: true },
    });
  });

  test('speaks HTTP/2 cleartext on its listener, and nothing else', async () => {
    await expect(fetch(`${service.url}/internal/health`)).rejects.toThrow();

    expect((await request(`${service.url}/internal/health`)).status).toBe(200);
    expect(service.receivedHttpVersions().at(-1)).toBe('2.0');
  });

  test("answers a caller with the caller's own orders, money as decimal strings, and the order's user as a reference", async () => {
    expect(
      await query(
        '{ orders { id userId symbol side type limitPrice quantity memo status user { id } } }',
        { token: tokenOf('u-alice') },
      ),
    ).toEqual({
      data: {
        orders: [
          {
            id: '1',
            userId: 'u-alice',
            symbol: 'BTC-USD',
            side: 'BUY',
            type: 'LIMIT',
            limitPrice: '64000.00',
            quantity: '0.50000000',
            memo: 'Limit order for BTC',
            status: 'OPEN',
            user: { id: 'u-alice' },
          },
          {
            id: '6',
            userId: 'u-alice',
            symbol: 'SOL-USD',
            side: 'SELL',
            type: 'LIMIT',
            limitPrice: '160.00',
            quantity: '5.00000000',
            memo: null,
            status: 'OPEN',
            user: { id: 'u-alice' },
          },
        ],
      },
    });
    expect(
      (await query('{ orders { id userId } }', { token: tokenOf('u-bob') }))
        .data,
    ).toEqual({
      orders: [
        { id: '2', userId: 'u-bob' },
        { id: '7', userId: 'u-bob' },
      ],
    });
  });

  test('resolves an order by key for its owner and an administrator', async () => {
    const order = (id: string) => [{ __typename: 'Order', id }];

    expect((await entities(tokenOf('u-alice'), order('1'))).data).toEqual({
      _entities: [{ id: '1', userId: 'u-alice', symbol: 'BTC-USD' }],
    });
    expect(
      (await entities(tokenOf('u-admin', 'ADMIN'), order('2'))).data,
    ).toEqual({
      _entities: [{ id: '2', userId: 'u-bob', symbol: 'BTC-USD' }],
    });
  });

  // What the gateway composes from: an order with a key that provides the user's key, and the user entity this service adds to.
  test('generates a federation schema with the keys, the provided field and the external field', () => {
    const schema = readFileSync(
      new URL('../schema.gql', import.meta.url),
      'utf8',
    );

    expect(schema).toContain('type Order @key(fields: "id")');
    expect(schema).toContain('type User @key(fields: "id")');
    expect(schema).toContain('user: User! @provides(fields: "id")');
    expect(schema).toContain('id: ID! @external');
    for (const scalar of ['Decimal', 'DateTime', 'JSON']) {
      expect(schema).toContain(`scalar ${scalar}`);
    }
  });
});

import { FastifyAdapter } from '@nestjs/platform-fastify';
import {
  errorCode,
  graphql,
  request,
  runSecret,
  sessionToken,
  startService,
  type ServiceHandle,
} from '@vcx/testing';
import { AppModule } from '../../src/app.module.js';

// The safe REST routes, and the authorization the caller roles and the object
// owners meet.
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

afterAll(async () => {
  await service?.stop();
});

const tokenOf = (sub: string, role: 'ADMIN' | 'USER' = 'USER'): string =>
  sessionToken(JWT_SECRET, { sub, sid: `s-${sub}`, role });
const alice = tokenOf('u-alice');
const bob = tokenOf('u-bob');
const admin = tokenOf('u-admin', 'ADMIN');
const query = (
  source: string,
  options: {
    token?: string;
    variables?: Record<string, unknown>;
    headers?: Record<string, string>;
  } = {},
) => graphql(`${service.url}/graphql`, source, options);
const call = (path: string, init: RequestInit = {}) =>
  request(`${service.url}${path}`, init);
const rest = (path: string, method: string, token: string, body?: unknown) =>
  call(path, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      authorization: `Bearer ${token}`,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const reset = () =>
  call('/internal/lab/reset', {
    method: 'POST',
    headers: { 'x-internal-token': SERVICE_TOKEN },
  });

// AC2 — every safe operation does what its row says.
describe('the safe operations (AC2)', () => {
  describe('the REST routes', () => {
    beforeEach(reset);

    test('POST /internal/admin/deposits credits a wallet, for an administrator', async () => {
      const answer = await rest('/internal/admin/deposits', 'POST', admin, {
        userId: 'u-carol',
        amount: '250.00',
      });
      expect(answer.status).toBe(200);
      expect(
        (
          (await answer.json()).wallets as Array<{
            asset: string;
            balance: string;
          }>
        ).find((wallet) => wallet.asset === 'USD'),
      ).toMatchObject({ asset: 'USD', balance: '2750.00' });
    });

    test('POST /internal/admin/prices/tick moves the markets, for an administrator', async () => {
      const answer = await rest('/internal/admin/prices/tick', 'POST', admin);
      expect(answer.status).toBe(200);
      const markets = (await answer.json()).markets as Array<{
        symbol: string;
        referencePrice: string;
      }>;
      expect(
        markets.find((market) => market.symbol === 'BTC-USD'),
      ).toMatchObject({ symbol: 'BTC-USD', referencePrice: '63700.00' });
    });

    test('POST /internal/wallets/withdraw pays out of the caller\u2019s wallet', async () => {
      const answer = await rest('/internal/wallets/withdraw', 'POST', bob, {
        amount: '100.00',
      });
      expect(answer.status).toBe(200);
      expect(
        (
          (await answer.json()).wallets as Array<{
            asset: string;
            balance: string;
          }>
        ).find((wallet) => wallet.asset === 'USD'),
      ).toMatchObject({ asset: 'USD', balance: '4900.00' });
    });

    test('PUT /internal/orders/:id writes the memo alone', async () => {
      const answer = await rest('/internal/orders/1', 'PUT', alice, {
        memo: 'renamed safely',
        status: 'FILLED',
      });
      expect(answer.status).toBe(200);
      expect((await answer.json()).order).toMatchObject({
        id: '1',
        memo: 'renamed safely',
        status: 'OPEN',
        userId: 'u-alice',
      });
    });

    test('GET /internal/reports/:id answers the caller\u2019s report', async () => {
      const answer = await rest('/internal/reports/1', 'GET', alice);
      expect(answer.status).toBe(200);
      expect(await answer.json()).toMatchObject({
        report: { storedName: 'statement-u-alice.csv' },
      });
    });

    test('GET /internal/reports/file/:name serves a stored report of the caller\u2019s', async () => {
      const answer = await call(
        '/internal/reports/file/statement-u-alice.csv',
        {
          headers: { authorization: `Bearer ${alice}` },
        },
      );
      expect(answer.status).toBe(200);
      expect(await answer.text()).toContain('asset,balance');
    });

    test('GET /internal/reports/trades.csv writes every cell as text', async () => {
      const answer = await call('/internal/reports/trades.csv', {
        headers: { authorization: `Bearer ${alice}` },
      });
      expect(await answer.text()).toContain("'=zazzles-lab-marker");
    });

    test('GET /internal/reports/trades.json answers an attachment', async () => {
      const answer = await call('/internal/reports/trades.json', {
        headers: { authorization: `Bearer ${alice}` },
      });
      expect(answer.headers.get('content-disposition')).toBe(
        'attachment; filename="trades.json"',
      );
      const body = (await answer.json()) as { trades: unknown[] };
      expect(body.trades.length).toBeGreaterThan(0);
    });
  });
});

// AC4 — authorization: the roles an operation names, and the objects it owns.
describe('authorization (AC4)', () => {
  beforeEach(reset);

  test('every operation marked admin answers FORBIDDEN to a user', async () => {
    expect(
      errorCode(
        await query(
          'query($userId: ID!) { wallets(userId: $userId) { asset } }',
          {
            token: alice,
            variables: { userId: 'u-erin' },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query(
          'mutation($userId: ID!, $amount: Decimal!) { deposit(userId: $userId, amount: $amount) { asset } }',
          {
            token: alice,
            variables: { userId: 'u-alice', amount: '1.00' },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query('mutation { tickPrices { symbol } }', { token: alice }),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query(
          'mutation($orderId: ID!, $tickId: ID!) { settleOrder(orderId: $orderId, tickId: $tickId) { id } }',
          {
            token: alice,
            variables: { orderId: '1', tickId: 'tick-x' },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query(
          'mutation($orderId: ID!) { matchOrder(orderId: $orderId) { id } }',
          {
            token: alice,
            variables: { orderId: '1' },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      (
        await rest('/internal/admin/deposits', 'POST', alice, {
          userId: 'u-alice',
          amount: '1.00',
        })
      ).status,
    ).toBe(403);
    expect(
      (await rest('/internal/admin/prices/tick', 'POST', alice, {})).status,
    ).toBe(403);
  });

  test('every own-data operation answers FORBIDDEN for another user\u2019s object', async () => {
    expect(
      errorCode(
        await query('query($id: ID!) { order(id: $id) { id } }', {
          token: alice,
          variables: { id: '2' },
        }),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query(
          'query($ref: String!) { orderByReference(ref: $ref) { id } }',
          {
            token: alice,
            variables: { ref: 'ord-2' },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query(
          'mutation($id: ID!, $input: UpdateOrderInput!) { updateOrder(id: $id, input: $input) { id } }',
          {
            token: alice,
            variables: { id: '2', input: { memo: 'x' } },
          },
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query('mutation($id: ID!) { cancelOrder(id: $id) { id } }', {
          token: alice,
          variables: { id: '2' },
        }),
      ),
    ).toBe('FORBIDDEN');
    expect(
      errorCode(
        await query('mutation($id: ID!) { cancelOrder(id: $id) { id } }', {
          token: alice,
          variables: { id: '1' },
        }),
      ),
    ).toBeUndefined();
    expect(
      (await rest('/internal/orders/2', 'PUT', alice, { memo: 'x' })).status,
    ).toBe(403);
    expect((await rest('/internal/reports/1', 'GET', bob)).status).toBe(404);
    expect(
      (
        await call('/internal/reports/file/statement-u-alice.csv', {
          headers: { authorization: `Bearer ${bob}` },
        })
      ).status,
    ).toBe(404);
  });

  test('NOT_FOUND where nothing is stored', async () => {
    expect(
      errorCode(
        await query('query($id: ID!) { order(id: $id) { id } }', {
          token: alice,
          variables: { id: '99' },
        }),
      ),
    ).toBe('NOT_FOUND');
    expect(
      errorCode(
        await query(
          'query($ref: String!) { orderByReference(ref: $ref) { id } }',
          {
            token: alice,
            variables: { ref: 'ord-99' },
          },
        ),
      ),
    ).toBe('NOT_FOUND');
    expect((await rest('/internal/reports/99', 'GET', alice)).status).toBe(404);
    expect(
      errorCode(
        await query('query($symbol: String!) { highPrice(symbol: $symbol) }', {
          variables: { symbol: 'NOPE-USD' },
        }),
      ),
    ).toBe('NOT_FOUND');
    expect(
      errorCode(
        await query(
          'query($symbol: String!) { settlementPrice(symbol: $symbol) }',
          {
            variables: { symbol: 'NOPE-USD' },
          },
        ),
      ),
    ).toBe('NOT_FOUND');
  });
});

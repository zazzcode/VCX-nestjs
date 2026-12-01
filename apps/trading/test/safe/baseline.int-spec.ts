import { FastifyAdapter } from '@nestjs/platform-fastify';
import { Decimal } from 'decimal.js';
import { DataSource } from 'typeorm';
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

// The safe operations of the service: what each row of the service
// specification says it does, the money the ledger says was conserved, the
// refusals the caller roles and the object owners meet, and the races the
// conditional updates hold.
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
const usdOf = async (token: string): Promise<string> => {
  const answer = await query('{ wallet { asset balance } }', { token });
  return (
    answer.data!.wallet as Array<{ asset: string; balance: string }>
  ).find((wallet) => wallet.asset === 'USD')!.balance;
};
const assetOf = async (
  token: string,
  asset: string,
): Promise<string | undefined> => {
  const answer = await query('{ wallet { asset balance } }', { token });
  return (
    answer.data!.wallet as Array<{ asset: string; balance: string }>
  ).find((wallet) => wallet.asset === asset)?.balance;
};

// AC1 — the fake data, after a start and again after a reset.
describe('the fake data (AC1)', () => {
  const expectSeed = async () => {
    const wallets = await query(
      'query($userId: ID!) { wallets(userId: $userId) { asset balance } }',
      { token: admin, variables: { userId: 'u-alice' } },
    );
    expect(wallets.data?.wallets).toEqual([
      { asset: 'BTC', balance: '0.00000000' },
      { asset: 'DOGE', balance: '0.00000000' },
      { asset: 'ETH', balance: '0.00000000' },
      { asset: 'SOL', balance: '0.00000000' },
      { asset: 'USD', balance: '10000.00' },
      { asset: 'XRP', balance: '0.00000000' },
    ]);

    const markets = await query('{ markets { symbol referencePrice } }');
    expect(markets.data?.markets).toEqual([
      { symbol: 'BTC-USD', referencePrice: '65000.00' },
      { symbol: 'DOGE-USD', referencePrice: '0.12' },
      { symbol: 'ETH-USD', referencePrice: '3200.00' },
      { symbol: 'SOL-USD', referencePrice: '150.00' },
      { symbol: 'XRP-USD', referencePrice: '0.50' },
    ]);

    // Two open limit orders per market, from different users: ten in all.
    const open = await query(
      'query { ordersAmong(ids: ["1","2","3","4","5","6","7","8","9","10"]) { id userId } }',
      { token: admin },
    );
    expect(open.data?.ordersAmong).toEqual([]); // none of them is the administrator's own
    const erinOrders = await query(
      'query($representations: [_Any!]!) { _entities(representations: $representations) { ... on User { id orders { id userId } } } }',
      {
        token: admin,
        variables: { representations: [{ __typename: 'User', id: 'u-erin' }] },
        // As the gateway calls an entity: with the service token.
        headers: { 'x-internal-token': SERVICE_TOKEN },
      },
    );
    expect(erinOrders.data).toEqual({
      _entities: [
        {
          id: 'u-erin',
          orders: [
            { id: '5', userId: 'u-erin' },
            { id: '10', userId: 'u-erin' },
          ],
        },
      ],
    });

    // Three trades per market, and one report per user.
    const dataSource = service.app.get<DataSource>(DataSource, {
      strict: false,
    });
    const trades = await dataSource.query(
      'SELECT symbol, COUNT(*) AS count FROM trades GROUP BY symbol ORDER BY symbol',
    );
    expect(trades).toEqual([
      { symbol: 'BTC-USD', count: '3' },
      { symbol: 'DOGE-USD', count: '3' },
      { symbol: 'ETH-USD', count: '3' },
      { symbol: 'SOL-USD', count: '3' },
      { symbol: 'XRP-USD', count: '3' },
    ]);
    const reports = await dataSource.query(
      'SELECT userId, kind FROM reports ORDER BY userId',
    );
    expect(reports).toEqual([
      { userId: 'u-alice', kind: 'statement' },
      { userId: 'u-bob', kind: 'statement' },
      { userId: 'u-carol', kind: 'statement' },
      { userId: 'u-dave', kind: 'statement' },
      { userId: 'u-erin', kind: 'statement' },
    ]);
  };

  test('holds after a start', expectSeed);
  test('holds again after a reset', async () => {
    await reset();
    await expectSeed();
  });
});

// AC3 — money is conserved: after a sequence of safe operations, every balance
// is the sum of that user's ledger entries for that asset.
describe('money is conserved by the safe operations (AC3)', () => {
  test('each balance equals the sum of its ledger entries', async () => {
    await reset();
    await query(
      'mutation($userId: ID!, $amount: Decimal!) { deposit(userId: $userId, amount: $amount) { asset } }',
      { token: admin, variables: { userId: 'u-alice', amount: '500.00' } },
    );
    await query(
      'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset } }',
      {
        token: alice,
        variables: { amount: '200.00' },
      },
    );
    await query(
      'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { id } }',
      {
        token: alice,
        variables: {
          input: {
            symbol: 'DOGE-USD',
            side: 'BUY',
            type: 'LIMIT',
            limitPrice: '0.12',
            quantity: '100.00000000',
          },
        },
      },
    );
    await query(
      'mutation($symbol: String!, $quantity: Decimal!) { buyAtMarket(symbol: $symbol, quantity: $quantity) { id } }',
      {
        token: alice,
        variables: { symbol: 'BTC-USD', quantity: '0.00010000' },
      },
    );
    await query(
      'mutation($id: ID!, $input: UpdateOrderInput!) { updateOrder(id: $id, input: $input) { id } }',
      {
        token: alice,
        variables: { id: '6', input: { memo: 'still resting' } },
      },
    );
    await query('mutation { tickPrices { symbol } }', { token: admin });
    await rest('/internal/admin/deposits', 'POST', admin, {
      userId: 'u-bob',
      amount: '75.00',
    });
    await rest('/internal/wallets/withdraw', 'POST', bob, { amount: '25.00' });

    const dataSource = service.app.get<DataSource>(DataSource, {
      strict: false,
    });
    const wallets = (await dataSource.query(
      'SELECT userId, asset, balance FROM wallets',
    )) as Array<{ userId: string; asset: string; balance: string }>;
    const entries = (await dataSource.query(
      'SELECT userId, asset, amount FROM ledger_entries',
    )) as Array<{ userId: string; asset: string; amount: string }>;

    expect(wallets.length).toBe(30);
    for (const wallet of wallets) {
      const summed = entries
        .filter(
          (entry) =>
            entry.userId === wallet.userId && entry.asset === wallet.asset,
        )
        .reduce(
          (sum, entry) => sum.plus(new Decimal(entry.amount)),
          new Decimal(0),
        );
      expect(
        summed.eq(new Decimal(wallet.balance)),
        `${wallet.userId}/${wallet.asset}: ${summed.toString()} against ${wallet.balance}`,
      ).toBe(true);
    }
  });
});

// AC5 — concurrency: the races the conditional updates hold.
describe('concurrency (AC5)', () => {
  beforeEach(reset);

  test('ten parallel withdrawals answer once and refuse nine', async () => {
    const answers = await Promise.all(
      Array.from({ length: 10 }, () =>
        query(
          'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset } }',
          {
            token: tokenOf('u-erin'),
            variables: { amount: '500.00' },
          },
        ),
      ),
    );
    expect(
      answers.filter((answer) => answer.errors === undefined),
    ).toHaveLength(1);
    expect(
      new Set(
        answers
          .filter((answer) => answer.errors !== undefined)
          .map((answer) => errorCode(answer)),
      ),
    ).toEqual(new Set(['CONFLICT']));
    expect(await usdOf(tokenOf('u-erin'))).toBe('0.00');
  });

  test('ten parallel REST withdrawals answer once and refuse nine', async () => {
    const answers = await Promise.all(
      Array.from({ length: 10 }, () =>
        rest('/internal/wallets/withdraw', 'POST', tokenOf('u-erin'), {
          amount: '500.00',
        }),
      ),
    );
    const statuses = answers.map((answer) => answer.status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);
    expect(statuses.filter((status) => status === 400)).toHaveLength(9);
    expect(await usdOf(tokenOf('u-erin'))).toBe('0.00');
  });

  test('two parallel tickPrices fill an order once', async () => {
    const ticks = await Promise.all([
      query('mutation { tickPrices { symbol } }', { token: admin }),
      query('mutation { tickPrices { symbol } }', { token: admin }),
    ]);
    expect(ticks.filter((tick) => tick.errors === undefined)).toHaveLength(2);
    expect(await assetOf(alice, 'BTC')).toBe('0.50000000');
    const order = await query(
      'query($id: ID!) { order(id: $id) { id status } }',
      {
        token: alice,
        variables: { id: '1' },
      },
    );
    expect(order.data?.order).toEqual({ id: '1', status: 'FILLED' });
    const trades = await query(
      'query($symbol: String!) { trades(symbol: $symbol, limit: 200) { orderId } }',
      { variables: { symbol: 'BTC-USD' } },
    );
    expect(
      (trades.data!.trades as Array<{ orderId: string }>).filter(
        (trade) => trade.orderId === '1',
      ),
    ).toHaveLength(3); // the two the seed wrote, and the one fill
  });
});

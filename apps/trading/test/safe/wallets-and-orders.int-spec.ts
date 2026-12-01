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

// The safe operations over wallets and orders: what each row of the service
// specification says the operation does, and the refusals the object owners meet.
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

// AC2 — every safe operation does what its row says.
describe('the safe operations (AC2)', () => {
  test('order answers the caller\u2019s own order', async () => {
    const answer = await query(
      'query($id: ID!) { order(id: $id) { id userId } }',
      {
        token: alice,
        variables: { id: '1' },
      },
    );
    expect(answer.data?.order).toEqual({ id: '1', userId: 'u-alice' });
  });

  test('orderByReference answers by the reference, ownership checked', async () => {
    const answer = await query(
      'query($ref: String!) { orderByReference(ref: $ref) { id userId } }',
      { token: alice, variables: { ref: 'ord-1' } },
    );
    expect(answer.data?.orderByReference).toEqual({
      id: '1',
      userId: 'u-alice',
    });
  });

  test('ordersAmong answers the caller\u2019s orders among a list', async () => {
    const answer = await query(
      'query($ids: [ID!]!) { ordersAmong(ids: $ids) { id userId } }',
      { token: alice, variables: { ids: ['1', '2', '6'] } },
    );
    expect(answer.data?.ordersAmong).toEqual([
      { id: '1', userId: 'u-alice' },
      { id: '6', userId: 'u-alice' },
    ]);
  });

  test('wallet answers the caller\u2019s balances', async () => {
    const answer = await query('{ wallet { asset balance } }', { token: bob });
    expect(
      (answer.data!.wallet as Array<{ asset: string; balance: string }>).find(
        (wallet) => wallet.asset === 'USD',
      ),
    ).toEqual({ asset: 'USD', balance: '5000.00' });
    expect(answer.data?.wallet).toHaveLength(6);
  });

  test('ledger answers the caller\u2019s entries', async () => {
    const answer = await query('{ ledger { asset amount kind } }', {
      token: alice,
    });
    expect(answer.data?.ledger).toEqual([
      { asset: 'USD', amount: '10000.00', kind: 'DEPOSIT' },
    ]);
  });

  test('wallets answers any user\u2019s balances, to an administrator', async () => {
    const answer = await query(
      'query($userId: ID!) { wallets(userId: $userId) { asset balance } }',
      { token: admin, variables: { userId: 'u-erin' } },
    );
    expect(answer.data?.wallets).toHaveLength(6);
  });

  describe('User.orders', () => {
    test('answers a user\u2019s orders through the entity', async () => {
      const answer = await query(
        'query($representations: [_Any!]!) { _entities(representations: $representations) { ... on User { id orders { id userId } } } }',
        {
          token: admin,
          variables: { representations: [{ __typename: 'User', id: 'u-bob' }] },
          // As the gateway calls an entity: with the service token.
          headers: { 'x-internal-token': SERVICE_TOKEN },
        },
      );
      expect(answer.data).toEqual({
        _entities: [
          {
            id: 'u-bob',
            orders: [
              { id: '2', userId: 'u-bob' },
              { id: '7', userId: 'u-bob' },
            ],
          },
        ],
      });
    });
  });

  describe('deposit', () => {
    beforeEach(reset);
    test('an administrator credits a wallet', async () => {
      const answer = await query(
        'mutation($userId: ID!, $amount: Decimal!) { deposit(userId: $userId, amount: $amount) { asset balance } }',
        { token: admin, variables: { userId: 'u-erin', amount: '500.00' } },
      );
      expect(
        (
          answer.data!.deposit as Array<{ asset: string; balance: string }>
        ).find((wallet) => wallet.asset === 'USD'),
      ).toEqual({ asset: 'USD', balance: '1000.00' });
    });
  });

  describe('withdraw', () => {
    beforeEach(reset);
    test('the caller withdraws from their own wallet', async () => {
      const answer = await query(
        'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset balance } }',
        { token: alice, variables: { amount: '200.00' } },
      );
      expect(
        (
          answer.data!.withdraw as Array<{ asset: string; balance: string }>
        ).find((wallet) => wallet.asset === 'USD'),
      ).toEqual({ asset: 'USD', balance: '9800.00' });
    });
    test('refuses more than the balance', async () => {
      const answer = await query(
        'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset balance } }',
        { token: alice, variables: { amount: '10000.01' } },
      );
      expect(errorCode(answer)).toBe('CONFLICT');
    });
  });

  describe('tickPrices', () => {
    beforeEach(reset);
    test('moves every price and fills the crossed orders once', async () => {
      const answer = await query(
        'mutation { tickPrices { symbol referencePrice } }',
        { token: admin },
      );
      const btc = (
        answer.data!.tickPrices as Array<{
          symbol: string;
          referencePrice: string;
        }>
      ).find((market) => market.symbol === 'BTC-USD');
      expect(btc).toEqual({ symbol: 'BTC-USD', referencePrice: '63700.00' });
      const order = await query(
        'query($id: ID!) { order(id: $id) { id status } }',
        { token: alice, variables: { id: '1' } },
      );
      expect(order.data?.order).toEqual({ id: '1', status: 'FILLED' });
      expect(await assetOf(alice, 'BTC')).toBe('0.50000000');
    });
  });

  describe('settleOrder', () => {
    beforeEach(reset);
    test('an administrator fills an order on a named tick, once', async () => {
      const first = await query(
        'mutation($orderId: ID!, $tickId: ID!) { settleOrder(orderId: $orderId, tickId: $tickId) { id status } }',
        { token: admin, variables: { orderId: '1', tickId: 'tick-safe-1' } },
      );
      expect(first.data?.settleOrder).toEqual({ id: '1', status: 'FILLED' });
      const second = await query(
        'mutation($orderId: ID!, $tickId: ID!) { settleOrder(orderId: $orderId, tickId: $tickId) { id status } }',
        { token: admin, variables: { orderId: '1', tickId: 'tick-safe-1' } },
      );
      expect(second.data?.settleOrder).toEqual({ id: '1', status: 'FILLED' });
      expect(await assetOf(alice, 'BTC')).toBe('0.50000000');
    });
  });

  describe('placeOrder', () => {
    beforeEach(reset);
    test('a limit order takes its funds at once', async () => {
      const answer = await query(
        'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { id status type memo } }',
        {
          token: alice,
          variables: {
            input: {
              symbol: 'DOGE-USD',
              side: 'BUY',
              type: 'LIMIT',
              limitPrice: '0.12',
              quantity: '100.00000000',
              memo: 'a safe limit order',
            },
          },
        },
      );
      expect(answer.data?.placeOrder).toMatchObject({
        status: 'OPEN',
        type: 'LIMIT',
        memo: 'a safe limit order',
      });
      // 100 DOGE at 0.12: twelve dollars held.
      expect(await usdOf(alice)).toBe('9988.00');
    });
    test('a market order fills at the server\u2019s price', async () => {
      const answer = await query(
        'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { status limitPrice } }',
        {
          token: alice,
          variables: {
            input: {
              symbol: 'BTC-USD',
              side: 'BUY',
              type: 'MARKET',
              quantity: '0.00010000',
            },
          },
        },
      );
      expect(answer.data?.placeOrder).toEqual({
        status: 'FILLED',
        limitPrice: '65000.00',
      });
      expect(await usdOf(alice)).toBe('9993.50');
      expect(await assetOf(alice, 'BTC')).toBe('0.00010000');
    });
  });

  describe('buyAtMarket', () => {
    beforeEach(reset);
    test('charges the server\u2019s price for the quantity', async () => {
      const answer = await query(
        'mutation($symbol: String!, $quantity: Decimal!) { buyAtMarket(symbol: $symbol, quantity: $quantity) { status limitPrice } }',
        {
          token: alice,
          variables: { symbol: 'BTC-USD', quantity: '0.00010000' },
        },
      );
      expect(answer.data?.buyAtMarket).toEqual({
        status: 'FILLED',
        limitPrice: '65000.00',
      });
      expect(await usdOf(alice)).toBe('9993.50');
    });
  });

  describe('cancelOrder', () => {
    beforeEach(reset);
    test('returns the funds of a cancelled limit order', async () => {
      const placed = await query(
        'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { id status } }',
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
      const id = (placed.data!.placeOrder as { id: string }).id;
      expect(await usdOf(alice)).toBe('9988.00');

      const cancelled = await query(
        'mutation($id: ID!) { cancelOrder(id: $id) { id status } }',
        { token: alice, variables: { id } },
      );
      expect(cancelled.data?.cancelOrder).toEqual({
        id,
        status: 'CANCELLED',
      });
      expect(await usdOf(alice)).toBe('10000.00');
    });
  });

  describe('updateOrder', () => {
    beforeEach(reset);
    test('changes the memo of the caller\u2019s order', async () => {
      const answer = await query(
        'mutation($id: ID!, $input: UpdateOrderInput!) { updateOrder(id: $id, input: $input) { id memo status userId } }',
        {
          token: alice,
          variables: { id: '1', input: { memo: 'a new note' } },
        },
      );
      expect(answer.data?.updateOrder).toMatchObject({
        id: '1',
        memo: 'a new note',
        status: 'OPEN',
        userId: 'u-alice',
      });
    });
  });

  test('convertExact converts at the asset\u2019s scale, half up', async () => {
    // A half minor unit rounds away from zero, as the named mode says.
    const rounded = await query(
      'mutation($asset: Asset!, $amount: Decimal!) { convertExact(asset: $asset, amount: $amount) }',
      { token: alice, variables: { asset: 'USD', amount: '8.205' } },
    );
    expect(rounded.data).toEqual({ convertExact: '8.21' });
    const exact = await query(
      'mutation($asset: Asset!, $amount: Decimal!) { convertExact(asset: $asset, amount: $amount) }',
      { token: alice, variables: { asset: 'BTC', amount: '0.12345678' } },
    );
    expect(exact.data).toEqual({ convertExact: '0.12345678' });
  });

  test('orders answers the caller\u2019s orders', async () => {
    const answer = await query('{ orders { id userId } }', { token: alice });
    expect(answer.data?.orders).toEqual([
      { id: '1', userId: 'u-alice' },
      { id: '6', userId: 'u-alice' },
    ]);
  });
});

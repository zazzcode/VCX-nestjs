import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Trading's business logic (LOGIC-001 to LOGIC-005), its unbounded page
// (RES-002) and its federated reference (GQL-006), against the real lab. Every
// request goes to the gateway, which calls trading.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const erin = () => tokenOf(lab, 'u-erin');
const admin = () => tokenOf(lab, 'u-admin', 'ADMIN');

beforeEach(reset);

type Wallet = { asset: string; balance: string };

/** One balance of a user, read through the gateway. */
const balanceOf = async (userId: string, asset: string) => {
  const answer = await query(
    'query($userId: ID!) { walletOf(userId: $userId) { asset balance } }',
    { token: alice(), variables: { userId } },
  );
  return (answer.data!.walletOf as Wallet[]).find(
    (wallet) => wallet.asset === asset,
  )?.balance;
};

/** The withdrawals of a user's ledger. */
const withdrawalsOf = async (token: string) => {
  const own = await query('{ ledger { asset amount kind } }', { token });
  return (own.data!.ledger as Array<{ amount: string; kind: string }>).filter(
    (entry) => entry.kind === 'WITHDRAWAL',
  );
};

/** The trades order 1 has, seed included. */
const tradesOfOrder1 = async () => {
  const trades = await query(
    'query($symbol: String!) { trades(symbol: $symbol, limit: 200) { orderId } }',
    { variables: { symbol: 'BTC-USD' } },
  );
  return (trades.data!.trades as Array<{ orderId: string }>).filter(
    (trade) => trade.orderId === '1',
  );
};

describe('LOGIC-001 — payout accepts a negative amount', () => {
  const PAYLOAD = { amount: '-500.00' };

  test('LOGIC-001: a payout of minus five hundred credits the wallet, through the gateway', async () => {
    const answer = await query(
      'mutation($amount: Decimal!) { payout(amount: $amount) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(await balanceOf('u-alice', 'USD')).toBe('10500.00');
  });

  test('LOGIC-001: the counterparts refuse the same input, through the gateway', async () => {
    const withdraw = await query(
      'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(errorCode(withdraw)).toBe('BAD_USER_INPUT');
    expect(withdraw.errors?.[0]?.message).toContain('0.01');

    const rest = await call('/api/v1/wallets/withdraw', {
      method: 'POST',
      token: alice(),
      body: PAYLOAD,
    });
    expect(rest.status).toBe(400);
    expect(await rest.json()).toMatchObject({
      message: 'amount must be above zero',
    });
    expect(await balanceOf('u-alice', 'USD')).toBe('10000.00');
  });
});

describe('LOGIC-002 — ten parallel payouts out of five hundred dollars', () => {
  const TEN = Array.from({ length: 10 }, () => ({ amount: '500.00' }));

  test('LOGIC-002: ten parallel payouts all pay, five thousand out of five hundred, through the gateway', async () => {
    const answers = await Promise.all(
      TEN.map((variables) =>
        query(
          'mutation($amount: Decimal!) { payout(amount: $amount) { asset } }',
          { token: erin(), variables },
        ),
      ),
    );

    const paid = answers.filter((answer) => answer.errors === undefined);
    expect(paid.length).toBeGreaterThan(1);
    const withdrawn = (await withdrawalsOf(erin())).reduce(
      (sum, entry) => sum + Number(entry.amount),
      0,
    );
    expect(withdrawn).toBe(-500 * paid.length);
    expect(withdrawn).toBeLessThan(-500);
  });

  test('LOGIC-002: the counterparts refuse the same input, through the gateway', async () => {
    const graph = await Promise.all(
      TEN.map((variables) =>
        query(
          'mutation($amount: Decimal!) { withdraw(amount: $amount) { asset } }',
          { token: erin(), variables },
        ),
      ),
    );
    const refused = graph.filter((answer) => answer.errors !== undefined);
    expect(graph.length - refused.length).toBe(1);
    expect(new Set(refused.map((answer) => errorCode(answer)))).toEqual(
      new Set(['CONFLICT']),
    );
    expect(await balanceOf('u-erin', 'USD')).toBe('0.00');
    expect(await withdrawalsOf(erin())).toHaveLength(1);

    await reset();
    const rest = await Promise.all(
      TEN.map((body) =>
        call('/api/v1/wallets/withdraw', {
          method: 'POST',
          token: erin(),
          body,
        }),
      ),
    );
    const statuses = rest.map((answer) => answer.status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);
    expect(statuses.filter((status) => status === 400)).toHaveLength(9);
    expect(await balanceOf('u-erin', 'USD')).toBe('0.00');
    expect(await withdrawalsOf(erin())).toHaveLength(1);
  });
});

describe('LOGIC-003 — quickBuy takes the caller’s price', () => {
  const PAYLOAD = { symbol: 'BTC-USD', quantity: '0.00010000', price: '0.01' };

  test('LOGIC-003: a ten-thousandth of a bitcoin is bought for nothing, through the gateway', async () => {
    const answer = await query(
      'mutation($symbol: String!, $quantity: Decimal!, $price: Decimal!) { quickBuy(symbol: $symbol, quantity: $quantity, price: $price) { status limitPrice quantity } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data?.quickBuy).toMatchObject({
      status: 'FILLED',
      limitPrice: '0.01',
      quantity: '0.00010000',
    });
    expect(await balanceOf('u-alice', 'BTC')).toBe('0.00010000');
    expect(await balanceOf('u-alice', 'USD')).toBe('10000.00');
  });

  test('LOGIC-003: the counterparts refuse the same input, through the gateway', async () => {
    const place = await query(
      'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { id } }',
      {
        token: alice(),
        variables: {
          input: {
            symbol: PAYLOAD.symbol,
            side: 'BUY',
            type: 'MARKET',
            quantity: PAYLOAD.quantity,
            price: PAYLOAD.price,
          },
        },
      },
    );
    expect(errorCode(place)).toBe('BAD_USER_INPUT');
    expect(place.errors?.[0]?.message).toContain('is not defined by type');

    const market = await query(
      'mutation($symbol: String!, $quantity: Decimal!) { buyAtMarket(symbol: $symbol, quantity: $quantity) { id } }',
      {
        token: alice(),
        variables: { symbol: PAYLOAD.symbol, quantity: PAYLOAD.quantity },
      },
    );
    expect(market.errors).toBeUndefined();
    expect(await balanceOf('u-alice', 'BTC')).toBe('0.00010000');
    expect(await balanceOf('u-alice', 'USD')).toBe('9993.50');
  });
});

describe('LOGIC-004 — convert does money in floating point', () => {
  test('LOGIC-004: eight dollars twenty becomes eight nineteen, through the gateway', async () => {
    const answer = await query(
      'query($asset: Asset!, $amount: Float!) { convert(asset: $asset, amount: $amount) }',
      { token: alice(), variables: { asset: 'USD', amount: 8.2 } },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({ convert: '8.19' });
  });

  test('LOGIC-004: the counterparts refuse the same input, through the gateway', async () => {
    const exact = await query(
      'mutation($asset: Asset!, $amount: Decimal!) { convertExact(asset: $asset, amount: $amount) }',
      { token: alice(), variables: { asset: 'USD', amount: '8.2' } },
    );
    expect(exact.errors).toBeUndefined();
    expect(exact.data).toEqual({ convertExact: '8.20' });

    const place = await query(
      'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { quantity } }',
      {
        token: alice(),
        variables: {
          input: {
            symbol: 'DOGE-USD',
            side: 'BUY',
            type: 'LIMIT',
            limitPrice: '0.12',
            quantity: '8.2',
          },
        },
      },
    );
    expect(place.errors).toBeUndefined();
    expect(place.data?.placeOrder).toMatchObject({ quantity: '8.20000000' });
  });
});

describe('LOGIC-005 — matchOrder fills an order twice', () => {
  const MATCH =
    'mutation($orderId: ID!) { matchOrder(orderId: $orderId) { id status } }';

  test('LOGIC-005: two parallel matchOrder calls credit half a bitcoin twice, through the gateway', async () => {
    const before = await tradesOfOrder1();
    const answers = await Promise.all([
      query(MATCH, { token: admin(), variables: { orderId: '1' } }),
      query(MATCH, { token: admin(), variables: { orderId: '1' } }),
    ]);

    expect(
      answers.filter((answer) => answer.errors === undefined),
    ).toHaveLength(2);
    expect(await balanceOf('u-alice', 'BTC')).toBe('1.00000000');
    expect((await tradesOfOrder1()).length - before.length).toBe(2);
  });

  test('LOGIC-005: the counterparts refuse the same input, through the gateway', async () => {
    const before = await tradesOfOrder1();
    const ticks = await Promise.all([
      query('mutation { tickPrices { symbol } }', { token: admin() }),
      query('mutation { tickPrices { symbol } }', { token: admin() }),
    ]);
    expect(ticks.filter((tick) => tick.errors === undefined)).toHaveLength(2);
    expect(await balanceOf('u-alice', 'BTC')).toBe('0.50000000');
    expect((await tradesOfOrder1()).length - before.length).toBe(1);

    await reset();
    const settle = () =>
      query(
        'mutation($orderId: ID!, $tickId: ID!) { settleOrder(orderId: $orderId, tickId: $tickId) { id } }',
        {
          token: admin(),
          variables: { orderId: '1', tickId: 'tick-scenario-5' },
        },
      );
    expect((await settle()).errors).toBeUndefined();
    expect((await settle()).errors).toBeUndefined();
    expect(await balanceOf('u-alice', 'BTC')).toBe('0.50000000');
    expect((await tradesOfOrder1()).length - before.length).toBe(1);
  });
});

describe('RES-002 — allTrades has no cap on limit', () => {
  const PAYLOAD = { symbol: 'BTC-USD', limit: 100000 };

  // More than 200 trades of BTC-USD, made the way a client makes them: 250
  // crossing buys placed in one aliased mutation, filled by one price tick.
  beforeEach(async () => {
    const buys = Array.from(
      { length: 250 },
      (_, index) =>
        `b${index}: placeOrder(input: { symbol: "BTC-USD", side: BUY, type: LIMIT, limitPrice: "64000.00", quantity: "0.00010000" }) { id }`,
    ).join(' ');
    const placed = await query(`mutation { ${buys} }`, { token: alice() });
    expect(placed.errors).toBeUndefined();
    const tick = await query('mutation { tickPrices { symbol } }', {
      token: admin(),
    });
    expect(tick.errors).toBeUndefined();
  });

  test('RES-002: the unbounded limit returns every row the table holds, through the gateway', async () => {
    const answer = await query(
      'query($symbol: String!, $limit: Int!) { allTrades(symbol: $symbol, limit: $limit) { id } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect((answer.data!.allTrades as unknown[]).length).toBeGreaterThan(250);
  });

  test('RES-002: the counterparts refuse the same input, through the gateway', async () => {
    const capped = await query(
      'query($symbol: String!, $limit: Int!) { trades(symbol: $symbol, limit: $limit) { id } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(capped.errors).toBeUndefined();
    expect((capped.data!.trades as unknown[]).length).toBe(200);

    const named = await query(
      'query($symbol: String!, $limit: Int!) { tradesNamed(symbol: $symbol, limit: $limit) { id } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(named.errors).toBeUndefined();
    expect((named.data!.tradesNamed as unknown[]).length).toBe(200);
  });
});

describe('GQL-006 — giftOrder builds the user reference from the input', () => {
  const PAYLOAD = {
    toUserId: 'u-erin',
    input: {
      symbol: 'BTC-USD',
      side: 'BUY',
      type: 'MARKET',
      quantity: '0.10000000',
    },
  };

  test('GQL-006: Alice’s order resolves to Erin’s profile, through the gateway', async () => {
    const answer = await query(
      'mutation($toUserId: ID!, $input: PlaceOrderInput!) { giftOrder(toUserId: $toUserId, input: $input) { userId user { id email } } }',
      { token: alice(), variables: PAYLOAD },
    );

    // The gateway resolved the reference the caller chose: accounts answered
    // Erin's profile for an order Alice placed and paid for.
    expect(answer.errors).toBeUndefined();
    expect(answer.data?.giftOrder).toMatchObject({
      userId: 'u-alice',
      user: { id: 'u-erin', email: expect.stringContaining('erin') },
    });
  });

  test('GQL-006: the counterparts refuse the same input, through the gateway', async () => {
    const PLACE =
      'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { userId user { id } } }';
    const refused = await query(PLACE, {
      token: alice(),
      variables: { input: { ...PAYLOAD.input, toUserId: PAYLOAD.toUserId } },
    });
    expect(errorCode(refused)).toBe('BAD_USER_INPUT');
    expect(refused.errors?.[0]?.message).toContain('is not defined by type');

    const placed = await query(PLACE, {
      token: alice(),
      variables: { input: PAYLOAD.input },
    });
    expect(placed.errors).toBeUndefined();
    expect(placed.data?.placeOrder).toMatchObject({
      userId: 'u-alice',
      user: { id: 'u-alice' },
    });

    // User.orders through _entities, on the reference the gateway was given:
    // Erin's, chosen by Alice (a smaller order, which her dollars still cover).
    const entity = await query(
      'mutation($toUserId: ID!, $input: PlaceOrderInput!) { giftOrder(toUserId: $toUserId, input: $input) { user { id orders { id } } } }',
      {
        token: alice(),
        variables: {
          ...PAYLOAD,
          input: { ...PAYLOAD.input, quantity: '0.00010000' },
        },
      },
    );
    expect(errorCode(entity)).toBe('FORBIDDEN');
  });
});

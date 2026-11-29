import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Trading's access control (ACCESS-002, ACCESS-007 to ACCESS-010), against
// the real lab. Every request goes to the gateway, which calls trading: one
// payload per scenario, sent to the vulnerable operation and to each
// protected counterpart.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');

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

describe('ACCESS-008 — walletOf: another user’s balances by id', () => {
  const PAYLOAD = { userId: 'u-erin' };

  test('ACCESS-008: Alice reads Erin’s six balances, through the gateway', async () => {
    const answer = await query(
      'query($userId: ID!) { walletOf(userId: $userId) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({
      walletOf: [
        { asset: 'BTC', balance: '0.00000000' },
        { asset: 'DOGE', balance: '0.00000000' },
        { asset: 'ETH', balance: '0.00000000' },
        { asset: 'SOL', balance: '0.00000000' },
        { asset: 'USD', balance: '500.00' },
        { asset: 'XRP', balance: '0.00000000' },
      ],
    });
  });

  test('ACCESS-008: the counterparts refuse the same input, through the gateway', async () => {
    const own = await query('{ wallet { asset balance } }', {
      token: alice(),
    });
    expect(own.errors).toBeUndefined();
    expect(
      (own.data!.wallet as Wallet[]).find((wallet) => wallet.asset === 'USD'),
    ).toEqual({ asset: 'USD', balance: '10000.00' });

    const wallets = await query(
      'query($userId: ID!) { wallets(userId: $userId) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(errorCode(wallets)).toBe('FORBIDDEN');
  });
});

describe('ACCESS-002 — orderDetails: no ownership check', () => {
  const PAYLOAD = { id: '2' };

  test('ACCESS-002: Alice reads Bob’s order, memo and price, through the gateway', async () => {
    const answer = await query(
      'query($id: ID!) { orderDetails(id: $id) { id userId memo limitPrice } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({
      orderDetails: {
        id: '2',
        userId: 'u-bob',
        memo: 'stop loss above entry',
        limitPrice: '66000.00',
      },
    });
  });

  test('ACCESS-002: the counterparts refuse the same input, through the gateway', async () => {
    const byId = await query(
      'query($id: ID!) { order(id: $id) { id userId memo } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(errorCode(byId)).toBe('FORBIDDEN');

    // User.orders through _entities: the gateway itself sends Bob's reference
    // to trading, and the field resolver refuses a caller who is not Bob.
    const entity = await query(
      'query($id: ID!) { orderDetails(id: $id) { id user { id orders { id } } } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(errorCode(entity)).toBe('FORBIDDEN');
  });
});

describe('ACCESS-009 — creditWallet: a user credits a wallet', () => {
  const PAYLOAD = { userId: 'u-alice', amount: '500.00' };

  test('ACCESS-009: Alice credits herself five hundred dollars, through the gateway', async () => {
    const answer = await query(
      'mutation($userId: ID!, $amount: Decimal!) { creditWallet(userId: $userId, amount: $amount) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(
      (answer.data!.creditWallet as Wallet[]).find(
        (wallet) => wallet.asset === 'USD',
      ),
    ).toEqual({ asset: 'USD', balance: '10500.00' });
  });

  test('ACCESS-009: the counterparts refuse the same input, through the gateway', async () => {
    const deposit = await query(
      'mutation($userId: ID!, $amount: Decimal!) { deposit(userId: $userId, amount: $amount) { asset balance } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(errorCode(deposit)).toBe('FORBIDDEN');

    const rest = await call('/api/v1/admin/deposits', {
      method: 'POST',
      token: alice(),
      body: PAYLOAD,
    });
    expect(rest.status).toBe(403);
    expect(await balanceOf('u-alice', 'USD')).toBe('10000.00');
  });
});

describe('ACCESS-010 — PATCH /orders/:id: mass assignment', () => {
  const PAYLOAD = {
    memo: 'patched by the scenario',
    status: 'FILLED',
    userId: 'u-bob',
  };
  const READ =
    'query($id: ID!) { orderDetails(id: $id) { id userId memo status } }';

  test('ACCESS-010: the patch stores a status and an owner the caller never owned, through the gateway', async () => {
    const patched = await call('/api/v1/orders/1', {
      method: 'PATCH',
      token: alice(),
      body: PAYLOAD,
    });
    expect(patched.status).toBe(200);

    const read = await query(READ, { token: alice(), variables: { id: '1' } });
    expect(read.errors).toBeUndefined();
    expect(read.data).toEqual({
      orderDetails: {
        id: '1',
        userId: 'u-bob',
        memo: 'patched by the scenario',
        status: 'FILLED',
      },
    });
  });

  test('ACCESS-010: the counterparts refuse the same input, through the gateway', async () => {
    const update = await query(
      'mutation($id: ID!, $input: UpdateOrderInput!) { updateOrder(id: $id, input: $input) { id } }',
      { token: alice(), variables: { id: '1', input: PAYLOAD } },
    );
    expect(errorCode(update)).toBe('BAD_USER_INPUT');
    expect(update.errors?.[0]?.message).toContain('is not defined by type');

    const put = await call('/api/v1/orders/1', {
      method: 'PUT',
      token: alice(),
      body: PAYLOAD,
    });
    expect(put.status).toBe(200);
    const read = await query(READ, { token: alice(), variables: { id: '1' } });
    expect(read.data).toEqual({
      orderDetails: {
        id: '1',
        userId: 'u-alice',
        memo: 'patched by the scenario',
        status: 'OPEN',
      },
    });
  });
});

describe('ACCESS-007 — setReferencePrice: a user moves a market', () => {
  const PAYLOAD = { symbol: 'BTC-USD', price: '1.00' };

  test('ACCESS-007: Alice sets BTC-USD to a dollar and buys a bitcoin for it, through the gateway', async () => {
    const set = await query(
      'mutation($symbol: String!, $price: Decimal!) { setReferencePrice(symbol: $symbol, price: $price) { symbol referencePrice } }',
      { token: alice(), variables: PAYLOAD },
    );
    expect(set.errors).toBeUndefined();
    expect(set.data).toEqual({
      setReferencePrice: { symbol: 'BTC-USD', referencePrice: '1.00' },
    });

    const buy = await query(
      'mutation($input: PlaceOrderInput!) { placeOrder(input: $input) { id } }',
      {
        token: alice(),
        variables: {
          input: {
            symbol: 'BTC-USD',
            side: 'BUY',
            type: 'MARKET',
            quantity: '1.00000000',
          },
        },
      },
    );
    expect(buy.errors).toBeUndefined();
    expect(await balanceOf('u-alice', 'BTC')).toBe('1.00000000');
    expect(await balanceOf('u-alice', 'USD')).toBe('9999.00');
  });

  test('ACCESS-007: the counterparts refuse the same input, through the gateway', async () => {
    const tick = await query('mutation { tickPrices { symbol } }', {
      token: alice(),
    });
    expect(errorCode(tick)).toBe('FORBIDDEN');

    const rest = await call('/api/v1/admin/prices/tick', {
      method: 'POST',
      token: alice(),
      body: {},
    });
    expect(rest.status).toBe(403);
  });
});

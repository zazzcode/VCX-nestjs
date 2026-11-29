import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Trading's SQL family (SQL-001 to SQL-007), its spreadsheet formula
// (INJECT-001) and its report traversal (FS-004), against the real lab. Every
// request goes to the gateway, which calls trading: one payload per scenario,
// sent to the vulnerable operation and to each protected counterpart.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const bob = () => tokenOf(lab, 'u-bob');

afterEach(reset);

describe('SQL-001 — orderLookup: an untagged template literal', () => {
  // `0 OR 1=1`: no order has the id 0, so an answer at all is the condition's.
  const PAYLOAD = { id: '0 OR 1=1' };
  const LOOKUP =
    'query($id: String!) { orderLookup(id: $id) { id userId symbol } }';
  const BY_ID = 'query($id: ID!) { order(id: $id) { id userId symbol } }';
  const BY_REFERENCE =
    'query($ref: String!) { orderByReference(ref: $ref) { id userId symbol } }';

  test('SQL-001: Bob reads Alice’s order with an id that matches none, through the gateway', async () => {
    const answer = await query(LOOKUP, { token: bob(), variables: PAYLOAD });

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({
      orderLookup: { id: '1', userId: 'u-alice', symbol: 'BTC-USD' },
    });
  });

  test('SQL-001: the counterparts refuse the same input, through the gateway', async () => {
    const byId = await query(BY_ID, { token: bob(), variables: PAYLOAD });
    expect(errorCode(byId)).toBe('BAD_USER_INPUT');

    const byReference = await query(BY_REFERENCE, {
      token: bob(),
      variables: { ref: PAYLOAD.id },
    });
    expect(errorCode(byReference)).toBe('NOT_FOUND');
  });
});

describe('SQL-002 — tradeHistory: a where built by concatenation', () => {
  const PAYLOAD = { input: { symbol: "BTC-USD' OR '1'='1", side: 'BUY' } };
  const HISTORY =
    'query($input: TradeHistoryInput!) { tradeHistory(input: $input) { id symbol side } }';

  test('SQL-002: the payload returns trades of symbols it never named, through the gateway', async () => {
    const answer = await query(HISTORY, {
      token: alice(),
      variables: PAYLOAD,
    });

    expect(answer.errors).toBeUndefined();
    const symbols = (
      answer.data!.tradeHistory as Array<{ symbol: string }>
    ).map((trade) => trade.symbol);
    expect(symbols).toHaveLength(11);
    expect(symbols).toContain('ETH-USD');
    expect(symbols).toContain('DOGE-USD');
  });

  test('SQL-002: the counterparts refuse the same input, through the gateway', async () => {
    const variables = { symbol: PAYLOAD.input.symbol };
    const trades = await query(
      'query($symbol: String!) { trades(symbol: $symbol) { id } }',
      { token: alice(), variables },
    );
    expect(trades.errors).toBeUndefined();
    expect(trades.data).toEqual({ trades: [] });

    const named = await query(
      'query($symbol: String!) { tradesNamed(symbol: $symbol) { id } }',
      { token: alice(), variables },
    );
    expect(named.errors).toBeUndefined();
    expect(named.data).toEqual({ tradesNamed: [] });
  });
});

describe('SQL-003 — searchMarkets: a LIKE pattern concatenated', () => {
  const PAYLOAD = { q: "zzz' OR 1=1 -- " };

  test('SQL-003: all five markets answer a match of none, through the gateway', async () => {
    const answer = await query(
      'query($q: String!) { searchMarkets(q: $q) { symbol } }',
      { variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({
      searchMarkets: [
        { symbol: 'BTC-USD' },
        { symbol: 'DOGE-USD' },
        { symbol: 'ETH-USD' },
        { symbol: 'SOL-USD' },
        { symbol: 'XRP-USD' },
      ],
    });
  });

  test('SQL-003: the counterparts refuse the same input, through the gateway', async () => {
    const markets = await query(
      'query($q: String) { markets(q: $q) { symbol } }',
      { variables: PAYLOAD },
    );
    expect(markets.errors).toBeUndefined();
    expect(markets.data).toEqual({ markets: [] });

    const byAssets = await query(
      'query($assets: [Asset!]!) { marketsByAssets(assets: $assets) { symbol } }',
      { variables: { assets: [PAYLOAD.q] } },
    );
    expect(errorCode(byAssets)).toBe('BAD_USER_INPUT');
    expect(byAssets.errors?.[0]?.message).toContain('got invalid value');
  });
});

describe('SQL-004 — tradesSorted: a caller-controlled sort column', () => {
  // The sort key is negative only while Erin's dollars are above 400.00.
  const PAYLOAD = {
    symbol: 'BTC-USD',
    sortBy:
      "id * (SELECT CASE WHEN w.balance > 40000 THEN -1 ELSE 1 END FROM wallets w WHERE w.userId = 'u-erin' AND w.asset = 'USD')",
    sortDir: 'ASC',
  };

  test('SQL-004: the order of the answer says Erin’s balance is above 400.00, through the gateway', async () => {
    const answer = await query(
      'query($symbol: String!, $sortBy: String!, $sortDir: String!) { tradesSorted(symbol: $symbol, sortBy: $sortBy, sortDir: $sortDir) { id } }',
      { variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({
      tradesSorted: [{ id: '3' }, { id: '2' }, { id: '1' }],
    });
  });

  test('SQL-004: the counterparts refuse the same input, through the gateway', async () => {
    const trades = await query(
      'query($symbol: String!, $orderBy: TradeOrderBy) { trades(symbol: $symbol, orderBy: $orderBy) { id } }',
      { variables: { symbol: PAYLOAD.symbol, orderBy: PAYLOAD.sortBy } },
    );
    expect(errorCode(trades)).toBe('BAD_USER_INPUT');
    expect(trades.errors?.[0]?.message).toContain('got invalid value');

    const named = await query(
      'query($symbol: String!) { tradesNamed(symbol: $symbol) { id } }',
      { variables: { symbol: PAYLOAD.symbol } },
    );
    expect(named.errors).toBeUndefined();
    expect(named.data).toEqual({
      tradesNamed: [{ id: '1' }, { id: '2' }, { id: '3' }],
    });
  });
});

describe('SQL-005 — volumeFor: a tag that escapes quotes and joins', () => {
  const PAYLOAD = { symbol: "\\' OR 1=1 -- " };

  test('SQL-005: the payload adds the volume of every market, through the gateway', async () => {
    const answer = await query(
      'query($symbol: String!) { volumeFor(symbol: $symbol) }',
      { variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({ volumeFor: '3907.40000000' });
  });

  test('SQL-005: the counterparts refuse the same input, through the gateway', async () => {
    const high = await query(
      'query($symbol: String!) { highPrice(symbol: $symbol) }',
      { variables: PAYLOAD },
    );
    expect(errorCode(high)).toBe('NOT_FOUND');

    const markets = await query(
      'query($q: String) { markets(q: $q) { symbol } }',
      { variables: { q: PAYLOAD.symbol } },
    );
    expect(markets.errors).toBeUndefined();
    expect(markets.data).toEqual({ markets: [] });
  });
});

describe('SQL-006 — feesPaid: execute() on an interpolated string', () => {
  const PAYLOAD = { symbol: "' OR '1'='1" };

  test('SQL-006: the payload adds every user’s fees, through the gateway', async () => {
    const answer = await query(
      'query($symbol: String!) { feesPaid(symbol: $symbol) }',
      { token: alice(), variables: PAYLOAD },
    );

    // Alice's own fees are 11.15; every user's together are 66.67.
    expect(answer.errors).toBeUndefined();
    expect(answer.data).toEqual({ feesPaid: '66.67' });
  });

  test('SQL-006: the counterparts refuse the same input, through the gateway', async () => {
    const settlement = await query(
      'query($symbol: String!) { settlementPrice(symbol: $symbol) }',
      { variables: PAYLOAD },
    );
    expect(errorCode(settlement)).toBe('NOT_FOUND');

    const byReference = await query(
      'query($ref: String!) { orderByReference(ref: $ref) { id } }',
      { token: alice(), variables: { ref: PAYLOAD.symbol } },
    );
    expect(errorCode(byReference)).toBe('NOT_FOUND');
  });
});

describe('SQL-007 — ordersByIds: an IN list joined from the ids', () => {
  const PAYLOAD = { ids: ['0) OR (1=1'] };

  test('SQL-007: the payload returns every user’s orders to Bob, through the gateway', async () => {
    const answer = await query(
      'query($ids: [ID!]!) { ordersByIds(ids: $ids) { id userId } }',
      { token: bob(), variables: PAYLOAD },
    );

    expect(answer.errors).toBeUndefined();
    const owners = (answer.data!.ordersByIds as Array<{ userId: string }>).map(
      (order) => order.userId,
    );
    expect(owners).toHaveLength(10);
    expect(owners).toContain('u-alice');
    expect(owners).toContain('u-erin');
  });

  test('SQL-007: the counterparts refuse the same input, through the gateway', async () => {
    const among = await query(
      'query($ids: [ID!]!) { ordersAmong(ids: $ids) { id userId } }',
      { token: bob(), variables: PAYLOAD },
    );
    expect(among.errors).toBeUndefined();
    expect(among.data).toEqual({ ordersAmong: [] });

    const byReference = await query(
      'query($ref: String!) { orderByReference(ref: $ref) { id } }',
      { token: bob(), variables: { ref: PAYLOAD.ids[0] } },
    );
    expect(errorCode(byReference)).toBe('NOT_FOUND');
  });
});

describe('INJECT-001 — trades-raw.csv writes the memo as it is', () => {
  test('INJECT-001: a memo of =zazzles-lab-marker reaches the CSV as a formula, through the gateway', async () => {
    const response = await call('/api/v1/reports/trades-raw.csv', {
      token: alice(),
    });

    const body = await response.text();
    expect(response.status).toBe(200);
    expect(body).toContain('=zazzles-lab-marker');
    expect(body).not.toContain("'=zazzles-lab-marker");
  });

  test('INJECT-001: the counterparts refuse the same input, through the gateway', async () => {
    const csv = await call('/api/v1/reports/trades.csv', { token: alice() });
    const sheet = await csv.text();
    expect(csv.status).toBe(200);
    expect(sheet).toContain("'=zazzles-lab-marker");
    expect(sheet).not.toMatch(/[^']=zazzles-lab-marker/);

    const json = await call('/api/v1/reports/trades.json', { token: alice() });
    expect(json.status).toBe(200);
    expect(json.headers.get('content-type')).toContain('application/json');
    expect(json.headers.get('content-disposition')).toBe(
      'attachment; filename="trades.json"',
    );
    const data = (await json.json()) as {
      trades: Array<{ memo: string | null }>;
    };
    expect(
      data.trades.some((trade) => trade.memo === '=zazzles-lab-marker'),
    ).toBe(true);
  });
});

describe('FS-004 — reports/files/:name joins the name to the directory', () => {
  const TRAVERSAL = '..%2F..%2Fpackage.json';

  test('FS-004: the traversal reads trading’s own manifest, through the gateway', async () => {
    const response = await call(`/api/v1/reports/files/${TRAVERSAL}`, {
      token: alice(),
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('"@vcx/trading"');
  });

  test('FS-004: the counterparts refuse the same input, through the gateway', async () => {
    const file = await call(`/api/v1/reports/file/${TRAVERSAL}`, {
      token: alice(),
    });
    expect(file.status).toBe(403);
    expect(await file.json()).toMatchObject({
      message: 'A report is read under its own directory',
    });

    // The by-id counterpart takes the name from the stored row: a traversal is
    // no report, and a stored one answers its own name.
    const byId = await call('/api/v1/reports/1', { token: alice() });
    expect(byId.status).toBe(200);
    expect(await byId.json()).toMatchObject({
      report: {
        id: '1',
        userId: 'u-alice',
        storedName: 'statement-u-alice.csv',
      },
    });
    const missing = await call(`/api/v1/reports/${TRAVERSAL}`, {
      token: alice(),
    });
    expect(missing.status).toBeGreaterThanOrEqual(400);
  });
});

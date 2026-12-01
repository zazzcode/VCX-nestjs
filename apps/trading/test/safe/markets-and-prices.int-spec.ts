import { FastifyAdapter } from '@nestjs/platform-fastify';
import {
  graphql,
  runSecret,
  startService,
  type ServiceHandle,
} from '@vcx/testing';
import { AppModule } from '../../src/app.module.js';

// The safe read operations over markets and prices: what each row of the
// service specification says the operation does.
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

const query = (
  source: string,
  options: {
    token?: string;
    variables?: Record<string, unknown>;
    headers?: Record<string, string>;
  } = {},
) => graphql(`${service.url}/graphql`, source, options);

// AC2 — every safe operation does what its row says.
describe('the safe operations (AC2)', () => {
  describe('markets(q)', () => {
    test('answers every market, and a bound search of them', async () => {
      const all = await query('{ markets { symbol } }');
      expect(all.data?.markets).toHaveLength(5);
      const some = await query(
        'query($q: String) { markets(q: $q) { symbol } }',
        { variables: { q: 'USD' } },
      );
      expect(some.data?.markets).toHaveLength(5);
      const none = await query(
        'query($q: String) { markets(q: $q) { symbol } }',
        {
          variables: { q: 'zzz' },
        },
      );
      expect(none.data?.markets).toEqual([]);
    });
  });

  test('marketsByAssets answers the markets of an enum list', async () => {
    const answer = await query(
      'query($assets: [Asset!]!) { marketsByAssets(assets: $assets) { symbol baseAsset } }',
      { variables: { assets: ['BTC', 'ETH'] } },
    );
    expect(answer.data?.marketsByAssets).toEqual([
      { symbol: 'BTC-USD', baseAsset: 'BTC' },
      { symbol: 'ETH-USD', baseAsset: 'ETH' },
    ]);
  });

  test('trades answers a symbol, ordered and paged', async () => {
    const answer = await query(
      'query($symbol: String!, $orderBy: TradeOrderBy) { trades(symbol: $symbol, orderBy: $orderBy) { price } }',
      { variables: { symbol: 'BTC-USD', orderBy: 'PRICE_HIGH' } },
    );
    expect(answer.data?.trades).toEqual([
      { price: '6550.00' },
      { price: '6450.00' },
      { price: '6400.00' },
    ]);
  });

  test('tradesNamed answers with named parameters and a side filter', async () => {
    const answer = await query(
      'query($symbol: String!, $side: Side) { tradesNamed(symbol: $symbol, side: $side) { side } }',
      { variables: { symbol: 'BTC-USD', side: 'BUY' } },
    );
    expect(answer.data?.tradesNamed).toEqual([
      { side: 'BUY' },
      { side: 'BUY' },
    ]);
  });

  test('highPrice answers the highest fill of a market', async () => {
    const answer = await query(
      'query($symbol: String!) { highPrice(symbol: $symbol) }',
      { variables: { symbol: 'BTC-USD' } },
    );
    expect(answer.data).toEqual({ highPrice: '6550.00' });
  });

  test('settlementPrice answers the reference price, prepared', async () => {
    const answer = await query(
      'query($symbol: String!) { settlementPrice(symbol: $symbol) }',
      { variables: { symbol: 'DOGE-USD' } },
    );
    expect(answer.data).toEqual({ settlementPrice: '0.12' });
  });
});

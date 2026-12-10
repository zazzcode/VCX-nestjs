export interface LabUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly password: string;
  readonly role: 'ADMIN' | 'USER';

  readonly startingUsdCents: number | null;
}

export interface LabMarket {
  readonly symbol: string;
  readonly baseAsset: string;
  readonly quoteAsset: 'USD';

  readonly referencePrice: string;
}

export const administrator: LabUser = {
  id: 'u-admin',
  email: 'admin@vcx.exchange',
  displayName: 'Admin',
  password: 'admin-lab-only',
  role: 'ADMIN',
  startingUsdCents: null,
};

export const labUsers: readonly LabUser[] = [
  administrator,
  {
    id: 'u-alice',
    email: 'alice@vcx.exchange',
    displayName: 'Alice',
    password: 'alice-lab-only',
    role: 'USER',
    startingUsdCents: 1_000_000,
  },
  {
    id: 'u-bob',
    email: 'bob@vcx.exchange',
    displayName: 'Bob',
    password: 'bob-lab-only',
    role: 'USER',
    startingUsdCents: 500_000,
  },
  {
    id: 'u-carol',
    email: 'carol@vcx.exchange',
    displayName: 'Carol',
    password: 'carol-lab-only',
    role: 'USER',
    startingUsdCents: 250_000,
  },
  {
    id: 'u-dave',
    email: 'dave@vcx.exchange',
    displayName: 'Dave',
    password: 'dave-lab-only',
    role: 'USER',
    startingUsdCents: 100_000,
  },
  {
    id: 'u-erin',
    email: 'erin@vcx.exchange',
    displayName: 'Erin',
    password: 'erin-lab-only',
    role: 'USER',
    startingUsdCents: 50_000,
  },
];

export const labStart = new Date('2026-01-01T00:00:00.000Z');

export const labMarkets: readonly LabMarket[] = [
  {
    symbol: 'BTC-USD',
    baseAsset: 'BTC',
    quoteAsset: 'USD',
    referencePrice: '65000.00',
  },
  {
    symbol: 'ETH-USD',
    baseAsset: 'ETH',
    quoteAsset: 'USD',
    referencePrice: '3200.00',
  },
  {
    symbol: 'SOL-USD',
    baseAsset: 'SOL',
    quoteAsset: 'USD',
    referencePrice: '150.00',
  },
  {
    symbol: 'XRP-USD',
    baseAsset: 'XRP',
    quoteAsset: 'USD',
    referencePrice: '0.50',
  },
  {
    symbol: 'DOGE-USD',
    baseAsset: 'DOGE',
    quoteAsset: 'USD',
    referencePrice: '0.12',
  },
];

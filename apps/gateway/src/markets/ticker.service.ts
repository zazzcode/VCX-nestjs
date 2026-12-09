import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InternalClientService } from '../internal/internal-client.service.js';

export interface MarketPrice {
  symbol: string;
  referencePrice: string;
}

export interface Ticker {
  markets: readonly MarketPrice[];
}

const MARKETS_QUERY = 'query { markets { symbol referencePrice } }';

@Injectable()
export class TickerService {
  constructor(private readonly internal: InternalClientService) {}

  async prices(): Promise<readonly MarketPrice[]> {
    let answer: Awaited<ReturnType<InternalClientService['forward']>>;
    try {
      answer = await this.ask();
    } catch {
      throw new ServiceUnavailableException('the ticker is unavailable');
    }
    const body = answer.body as
      { data?: { markets?: MarketPrice[] } } | undefined;
    const markets = body?.data?.markets;
    if (answer.status !== 200 || !Array.isArray(markets)) {
      throw new ServiceUnavailableException('the ticker is unavailable');
    }
    return markets;
  }

  ask(): Promise<Awaited<ReturnType<InternalClientService['forward']>>> {
    return this.internal.forward('trading', 'POST', '/graphql', {
      body: { query: MARKETS_QUERY },
      contentType: 'application/json',
    });
  }

  async ticker(): Promise<Ticker> {
    return { markets: await this.prices() };
  }
}

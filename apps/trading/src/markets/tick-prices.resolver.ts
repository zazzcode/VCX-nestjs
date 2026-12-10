import { Mutation, Resolver } from '@nestjs/graphql';
import { Roles } from '@vcx/internal-auth';
import { Market } from './market.model.js';
import { MarketsService } from './markets.service.js';

@Resolver()
export class TickPricesResolver {
  constructor(private readonly markets: MarketsService) {}

  @Roles('ADMIN')
  @Mutation(() => [Market])
  tickPrices(): Promise<Market[]> {
    return this.markets.tick();
  }
}

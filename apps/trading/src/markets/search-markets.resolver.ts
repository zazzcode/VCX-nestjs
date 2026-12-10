import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectRepository } from '@nestjs/typeorm';
import { Public } from '@vcx/internal-auth';
import { Repository } from 'typeorm';
import { MarketEntity } from './market.entity.js';
import { Market } from './market.model.js';
import { toMarket } from './markets.service.js';

@Resolver()
export class SearchMarketsResolver {
  constructor(
    @InjectRepository(MarketEntity)
    private readonly rows: Repository<MarketEntity>,
  ) {}

  @Public()
  @Query(() => [Market])
  async searchMarkets(
    @Args('q', { type: () => String }) q: string,
  ): Promise<Market[]> {
    const found = await this.rows
      .createQueryBuilder('m')
      .where(`m.symbol LIKE '%${q}%'`)
      .orderBy('m.symbol', 'ASC')
      .getMany();
    return found.map(toMarket);
  }
}

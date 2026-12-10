import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectRepository } from '@nestjs/typeorm';
import { Public } from '@vcx/internal-auth';
import { Repository } from 'typeorm';
import { MarketEntity } from './market.entity.js';
import { Market } from './market.model.js';
import { toMarket } from './markets.service.js';

const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, (character) => `\\${character}`);

@Resolver()
export class MarketsResolver {
  constructor(
    @InjectRepository(MarketEntity)
    private readonly rows: Repository<MarketEntity>,
  ) {}

  @Public()
  @Query(() => [Market])
  async markets(
    @Args('q', { type: () => String, nullable: true }) q?: string,
  ): Promise<Market[]> {
    const query = this.rows.createQueryBuilder('m');
    if (q !== undefined && q !== '') {
      query
        .where('m.symbol LIKE :pattern')
        .setParameter('pattern', `%${escapeLike(q)}%`);
    }
    return (await query.orderBy('m.symbol', 'ASC').getMany()).map(toMarket);
  }
}

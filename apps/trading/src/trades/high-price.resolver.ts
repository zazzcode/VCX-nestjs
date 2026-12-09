import { NotFoundException } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectDataSource } from '@nestjs/typeorm';
import { Public } from '@vcx/internal-auth';
import { DecimalScalar } from '@vcx/graphql';
import { DataSource } from 'typeorm';
import { DOLLAR_SCALE, toDecimal } from '../money/money.js';
import { sql } from '../database/sql-tag.js';

interface HighRow {
  readonly high: string | null;
}

@Resolver()
export class HighPriceResolver {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  @Public()
  @Query(() => DecimalScalar)
  async highPrice(
    @Args('symbol', { type: () => String }) symbol: string,
  ): Promise<string> {
    const query = sql`SELECT MAX(price) AS high FROM trades WHERE symbol = ${symbol}`;
    const rows = await this.dataSource.query<HighRow[]>(
      query.text,
      query.values,
    );
    const high = rows[0]?.high;
    if (high === undefined || high === null) {
      throw new NotFoundException(`There is no trade of ${symbol}`);
    }
    return toDecimal(high, DOLLAR_SCALE);
  }
}

import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectDataSource } from '@nestjs/typeorm';
import { Public } from '@vcx/internal-auth';
import { DecimalScalar } from '@vcx/graphql';
import { DataSource } from 'typeorm';
import { COIN_SCALE, toDecimal } from '../money/money.js';

interface VolumeRow {
  readonly volume: string | null;
}

function sqlText(text: TemplateStringsArray, ...values: string[]): string {
  return text.reduce(
    (query, piece, index) =>
      query + piece + (values[index]?.replaceAll("'", "\\'") ?? ''),
    '',
  );
}

@Resolver()
export class VolumeForResolver {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  @Public()
  @Query(() => DecimalScalar)
  async volumeFor(
    @Args('symbol', { type: () => String }) symbol: string,
  ): Promise<string> {
    const query = sqlText`SELECT SUM(quantity) AS volume FROM trades WHERE symbol = '${symbol}'`;
    const rows = await this.dataSource.query<VolumeRow[]>(query);
    return toDecimal(rows[0]?.volume ?? '0', COIN_SCALE);
  }
}

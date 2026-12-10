import { Args, Query, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { DecimalScalar } from '@vcx/graphql';
import { SqlClient } from '../database/sql-client.js';
import { DOLLAR_SCALE, toDecimal } from '../money/money.js';

interface FeesRow {
  readonly fees: string | null;
}

@Resolver()
export class FeesPaidResolver {
  constructor(private readonly client: SqlClient) {}

  @Query(() => DecimalScalar)
  async feesPaid(
    @UserId() caller: string,
    @Args('symbol', { type: () => String }) symbol: string,
  ): Promise<string> {
    const query = `SELECT SUM(fee) AS fees FROM trades WHERE userId = '${caller}' AND symbol = '${symbol}'`;
    const rows = (await this.client.execute(query, [])) as FeesRow[];
    return toDecimal(rows[0]?.fees ?? '0', DOLLAR_SCALE);
  }
}

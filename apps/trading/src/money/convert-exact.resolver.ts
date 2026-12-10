import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { DecimalScalar } from '@vcx/graphql';
import { Decimal } from 'decimal.js';
import { Asset, scaleOf, toDecimal } from './money.js';

@Resolver()
export class ConvertExactResolver {
  @Mutation(() => DecimalScalar)
  convertExact(
    @UserId() caller: string,
    @Args('asset', { type: () => Asset }) asset: Asset,
    @Args('amount', { type: () => DecimalScalar }) amount: string,
  ): string {
    const minor = new Decimal(amount)
      .times(new Decimal(10).pow(scaleOf(asset)))
      .toFixed(0, Decimal.ROUND_HALF_UP);
    return toDecimal(minor, scaleOf(asset));
  }
}

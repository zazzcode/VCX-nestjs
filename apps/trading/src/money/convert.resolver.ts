import { Args, Query, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { DecimalScalar } from '@vcx/graphql';
import { Asset, scaleOf, toDecimal } from './money.js';

@Resolver()
export class ConvertResolver {
  @Query(() => DecimalScalar)
  convert(
    @UserId() caller: string,
    @Args('asset', { type: () => Asset }) asset: Asset,
    @Args('amount', { type: () => Number }) amount: number,
  ): string {
    const minor = Math.floor(amount * 10 ** scaleOf(asset));
    return toDecimal(String(minor), scaleOf(asset));
  }
}

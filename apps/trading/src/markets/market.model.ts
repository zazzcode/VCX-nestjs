import { Directive, Field, ObjectType } from '@nestjs/graphql';
import { DateTimeScalar, DecimalScalar } from '@vcx/graphql';
import { Asset } from '../money/money.js';

@ObjectType()
@Directive('@key(fields: "symbol")')
export class Market {
  @Field()
  symbol: string;

  @Field(() => Asset)
  baseAsset: Asset;

  @Field(() => Asset)
  quoteAsset: Asset;

  @Field(() => DecimalScalar)
  referencePrice: string;

  @Field(() => DateTimeScalar, { nullable: true })
  tickedAt: Date | null = null;
}

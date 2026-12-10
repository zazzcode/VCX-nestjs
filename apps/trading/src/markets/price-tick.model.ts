import { Field, ID, ObjectType } from '@nestjs/graphql';
import { DateTimeScalar, DecimalScalar } from '@vcx/graphql';

@ObjectType()
export class PriceTick {
  @Field(() => ID)
  id: string;

  @Field()
  symbol: string;

  @Field(() => DecimalScalar)
  previousPrice: string;

  @Field(() => DecimalScalar)
  newPrice: string;

  @Field(() => DateTimeScalar)
  createdAt: Date;
}

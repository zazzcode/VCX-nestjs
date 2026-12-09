import { Field, ID, ObjectType } from '@nestjs/graphql';
import { DecimalScalar } from '@vcx/graphql';
import { Asset } from '../money/money.js';

@ObjectType()
export class Wallet {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field(() => Asset)
  asset: Asset;

  @Field(() => DecimalScalar)
  balance: string;
}

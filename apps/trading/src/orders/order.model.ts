import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';
import { DateTimeScalar, DecimalScalar } from '@vcx/graphql';
import { OrderSide, OrderStatus, OrderType } from './order.entity.js';
import { User } from './user.model.js';

@ObjectType()
@Directive('@key(fields: "id")')
export class Order {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field()
  symbol: string;

  @Field(() => OrderSide)
  side: OrderSide;

  @Field(() => OrderType)
  type: OrderType;

  @Field(() => DecimalScalar)
  limitPrice: string;

  @Field(() => DecimalScalar)
  quantity: string;

  @Field(() => String, { nullable: true })
  memo: string | null;

  @Field(() => OrderStatus)
  status: OrderStatus;

  @Field(() => DateTimeScalar)
  createdAt!: Date;

  @Field(() => User)
  @Directive('@provides(fields: "id")')
  user?: User;
}

import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';
import { Order } from './order.model.js';

@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  @Directive('@external')
  id: string;

  @Field(() => [Order])
  orders: Order[];
}

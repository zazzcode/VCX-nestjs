import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';
import { JsonScalar } from '@vcx/graphql';
import { Alert } from './alert.model.js';

@ObjectType()
@Directive('@key(fields: "id")')
@Directive('@extends')
export class User {
  @Field(() => ID)
  @Directive('@external')
  id: string;

  @Field(() => [Alert])
  alerts: Alert[];

  @Field(() => String, { nullable: true })
  webhookUrl: string | null;

  @Field(() => JsonScalar)
  notificationSettings: unknown;
}

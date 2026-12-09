import { Field, ID, ObjectType } from '@nestjs/graphql';
import { DateTimeScalar } from '@vcx/graphql';
import { User } from '../users/user.model.js';

@ObjectType()
export class Session {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field(() => DateTimeScalar)
  createdAt: Date;

  @Field(() => DateTimeScalar)
  expiresAt: Date;
}

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken: string;

  @Field(() => User)
  user: User;
}

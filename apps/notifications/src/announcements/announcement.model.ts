import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';
import { DateTimeScalar } from '@vcx/graphql';

@ObjectType()
@Directive('@key(fields: "id")')
export class Announcement {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field()
  body: string;

  @Field(() => ID)
  authorId: string;

  @Field(() => DateTimeScalar)
  createdAt: Date;

  @Field(() => DateTimeScalar, { nullable: true })
  sentAt: Date | null;
}

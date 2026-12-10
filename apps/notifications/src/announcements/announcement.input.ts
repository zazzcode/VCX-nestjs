import { Field, InputType } from '@nestjs/graphql';
import { IsString, MaxLength } from 'class-validator';

@InputType()
export class AnnouncementInput {
  @IsString()
  @MaxLength(200)
  @Field()
  title: string;

  @IsString()
  @MaxLength(10_000)
  @Field()
  body: string;
}

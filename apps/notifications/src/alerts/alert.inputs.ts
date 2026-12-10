import { Field, InputType } from '@nestjs/graphql';
import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { DecimalScalar } from '@vcx/graphql';
import { AlertDirection } from './alert.model.js';

@InputType()
export class CreateAlertInput {
  @IsString()
  @Length(1, 16)
  @Field()
  symbol: string;

  @IsIn(['ABOVE', 'BELOW'])
  @Field(() => AlertDirection)
  direction: AlertDirection;

  @IsString()
  @Field(() => DecimalScalar)
  threshold: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Field(() => String, { nullable: true })
  label?: string;
}

@InputType()
export class RuleInput {
  @IsString()
  @Length(1, 200)
  @Field()
  symbol: string;

  @IsIn(['ABOVE', 'BELOW'])
  @Field(() => AlertDirection)
  direction: AlertDirection;

  @IsString()
  @Field(() => DecimalScalar)
  threshold: string;
}

@InputType()
export class PriceInput {
  @IsString()
  @Length(1, 16)
  @Field()
  symbol: string;

  @IsString()
  @Field(() => DecimalScalar)
  price: string;
}

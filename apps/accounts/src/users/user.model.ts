import { registerEnumType } from '@nestjs/graphql';
import { DateTimeScalar, JsonScalar } from '@vcx/graphql';
import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';

export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

registerEnumType(Role, { name: 'Role' });

export enum PreferenceName {
  THEME = 'THEME',
  LANGUAGE = 'LANGUAGE',
  CURRENCY = 'CURRENCY',
  MARKETING_EMAILS = 'MARKETING_EMAILS',
}

registerEnumType(PreferenceName, { name: 'PreferenceName' });

export enum UserOrderBy {
  NEWEST = 'NEWEST',
  OLDEST = 'OLDEST',
  EMAIL = 'EMAIL',
  DISPLAY_NAME = 'DISPLAY_NAME',
}

registerEnumType(UserOrderBy, { name: 'UserOrderBy' });

@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  displayName: string;

  @Field(() => Role)
  role: Role;

  @Field(() => JsonScalar)
  preferences: Record<string, unknown>;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  @Field(() => DateTimeScalar)
  createdAt: Date;
}

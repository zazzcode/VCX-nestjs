import {
  Args,
  ID,
  InputType,
  Int,
  Mutation,
  ObjectType,
  Parent,
  Query,
  ResolveReference,
  Resolver,
  Field,
} from '@nestjs/graphql';
import { BadRequestException } from '@nestjs/common';
import { MAX_LIMIT } from '@vcx/graphql';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Roles } from '@vcx/internal-auth';
import lodash from 'lodash';
import { Role, User, UserOrderBy } from './user.model.js';
import { UsersService } from './users.service.js';

@InputType()
export class UserSearchInput {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Field({ nullable: true })
  q?: string;

  @IsOptional()
  @IsEnum(Role)
  @Field(() => Role, { nullable: true })
  role?: Role;
}

@InputType()
export class CreateUserInput {
  @IsEmail()
  @Field()
  email!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9_ ]{1,80}$/, {
    message: 'A display name is 1 to 80 letters, digits, underscores or spaces',
  })
  @Field()
  displayName!: string;

  @IsString()
  @MinLength(8)
  @Field()
  password!: string;

  @IsOptional()
  @IsEnum(Role)
  @Field(() => Role, { nullable: true })
  role?: Role;
}

@ObjectType()
export class UserStats {
  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  admins!: number;

  @Field(() => Int)
  users!: number;
}

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly users: UsersService) {}

  @ResolveReference()
  reference(@Parent() reference: { id: string }): Promise<User | null> {
    return this.users.byId(reference.id);
  }

  @Roles('ADMIN')
  @Query(() => User, { nullable: true })
  user(@Args('id', { type: () => ID }) id: string): Promise<User | null> {
    return this.users.byId(id);
  }

  @Roles('ADMIN')
  @Query(() => [User], { name: 'users' })
  listUsers(
    @Args('role', { type: () => Role, nullable: true }) role?: Role,
    @Args('q', { nullable: true }) q?: string,
    @Args('orderBy', { type: () => UserOrderBy, nullable: true })
    orderBy?: UserOrderBy,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
    @Args('offset', { type: () => Int, nullable: true }) offset?: number,
  ): Promise<User[]> {
    checkedLimit(limit);
    return this.users.page({
      role,
      q: q === undefined ? undefined : lodash.trimEnd(q),
      orderBy,
      limit,
      offset,
    });
  }

  @Roles('ADMIN')
  @Query(() => [User], { name: 'searchUsers' })
  search(
    @Args('query') query: UserSearchInput,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
    @Args('offset', { type: () => Int, nullable: true }) offset?: number,
  ): Promise<User[]> {
    checkedLimit(limit);
    return this.users.search(query.q ?? '', {
      role: query.role,
      limit,
      offset,
    });
  }

  @Roles('ADMIN')
  @Query(() => UserStats, { name: 'userStats' })
  stats(): Promise<UserStats> {
    return this.users.stats();
  }

  @Roles('ADMIN')
  @Mutation(() => User)
  createUser(@Args('input') input: CreateUserInput): Promise<User> {
    return this.users.create(input);
  }
}

function checkedLimit(limit: number | undefined): void {
  if (limit !== undefined && (limit < 1 || limit > MAX_LIMIT)) {
    throw new BadRequestException(`A page asks for at most ${MAX_LIMIT} users`);
  }
}

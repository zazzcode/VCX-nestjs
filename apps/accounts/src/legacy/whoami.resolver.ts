import { UseGuards } from '@nestjs/common';
import { ID, ObjectType, Query, Resolver, Field } from '@nestjs/graphql';
import { CurrentUser, Public, type TokenPayload } from '@vcx/internal-auth';
import { Role } from '../users/user.model.js';
import { UsersService } from '../users/users.service.js';
import { LegacyTokenGuard } from './legacy-token.guard.js';

@ObjectType()
export class UserRecord {
  @Field(() => ID)
  id!: string;

  @Field()
  email!: string;

  @Field()
  displayName!: string;

  @Field()
  passwordHash!: string;

  @Field(() => Role)
  role!: Role;
}

@Resolver()
export class WhoAmIResolver {
  constructor(private readonly users: UsersService) {}

  @Public()
  @UseGuards(LegacyTokenGuard)
  @Query(() => UserRecord, { name: 'whoAmI', nullable: true })
  async whoAmI(
    @CurrentUser() caller: TokenPayload,
  ): Promise<UserRecord | null> {
    const account = await this.users.documentById(caller.sub);
    if (account === null) {
      return null;
    }
    return {
      id: account._id,
      email: account.email,
      displayName: account.displayName,
      passwordHash: account.passwordHash,
      role: account.role,
    };
  }
}

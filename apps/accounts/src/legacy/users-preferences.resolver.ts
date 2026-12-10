import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { JsonScalar } from '@vcx/graphql';
import { UsersService } from '../users/users.service.js';

@Resolver()
export class UsersPreferencesResolver {
  constructor(private readonly users: UsersService) {}

  @Query(() => JsonScalar, { nullable: true })
  async userPreferences(
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<Record<string, unknown> | null> {
    const account = await this.users.documentById(userId);
    if (account === null) {
      return null;
    }

    return { email: account.email, preferences: account.preferences };
  }
}

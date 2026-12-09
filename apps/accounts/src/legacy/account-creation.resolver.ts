import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { User } from '../users/user.model.js';
import { CreateUserInput } from '../users/users.resolver.js';
import { UsersService } from '../users/users.service.js';

@Resolver()
export class AccountCreationResolver {
  constructor(private readonly users: UsersService) {}

  @Mutation(() => User)
  createUserAccount(@Args('input') input: CreateUserInput): Promise<User> {
    return this.users.create(input);
  }
}

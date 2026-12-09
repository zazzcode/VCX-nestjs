import { Inject } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { JsonScalar } from '@vcx/graphql';
import { MONGO_DATABASE } from '../database/mongo.store.js';
import type { MongoDatabase } from '../database/database.module.js';
import { USERS_COLLECTION, type UserDocument } from '../users/user.document.js';
import { User } from '../users/user.model.js';
import { toUser } from '../users/users.service.js';

@Resolver()
export class UsersLookupResolver {
  constructor(
    @Inject(MONGO_DATABASE) private readonly database: MongoDatabase,
  ) {}

  @Query(() => [JsonScalar], { name: 'findUsers' })
  async findUsers(
    @Args('filter', { type: () => JsonScalar, nullable: true })
    filter?: Record<string, unknown>,
    @Args('sortBy', { nullable: true }) sortBy?: string,
    @Args('fields', { type: () => JsonScalar, nullable: true })
    fields?: Record<string, unknown>,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<unknown[]> {
    const users = this.database.collection<UserDocument>(USERS_COLLECTION);

    return users
      .find(filter ?? {}, { projection: fields })
      .sort(sortBy === undefined ? {} : { [sortBy]: 1 })
      .limit(limit ?? 0)
      .toArray();
  }

  @Query(() => [User], { name: 'findUsersByName' })
  async findUsersByName(
    @Args('q') q: string,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<User[]> {
    const users = this.database.collection<UserDocument>(USERS_COLLECTION);

    const found = await users
      .find({ displayName: { $regex: q, $options: 'i' } })
      .limit(limit ?? 50)
      .toArray();
    return found.map(toUser);
  }

  @Query(() => [User], { name: 'usersAll' })
  async usersAll(
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<User[]> {
    const users = this.database.collection<UserDocument>(USERS_COLLECTION);

    const found = await users
      .find()
      .sort({ email: 1 })
      .limit(limit ?? 0)
      .toArray();
    return found.map(toUser);
  }
}

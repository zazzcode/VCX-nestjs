import { Inject, Injectable } from '@nestjs/common';
import { Collection } from 'mongodb';
import { DEFAULT_LIMIT, MAX_LIMIT, clampLimit } from '@vcx/graphql';
import type { MongoDatabase } from '../database/database.module.js';
import { MONGO_DATABASE } from '../database/mongo.store.js';
import {
  USERS_COLLECTION,
  type Preferences,
  type UserDocument,
} from './user.document.js';
import { Role, UserOrderBy } from './user.model.js';

const SORT_BY_ORDER: Record<UserOrderBy, Record<string, 1 | -1>> = {
  NEWEST: { createdAt: -1 },
  OLDEST: { createdAt: 1 },
  EMAIL: { email: 1 },
  DISPLAY_NAME: { displayName: 1 },
};

export interface UserPage {
  users: UserDocument[];
  limit: number;
  offset: number;
}

function anchoredPattern(text: string): RegExp {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}$`, 'i');
}

@Injectable()
export class UsersRepository {
  private readonly users: Collection<UserDocument>;

  constructor(@Inject(MONGO_DATABASE) database: MongoDatabase) {
    this.users = database.collection<UserDocument>(USERS_COLLECTION);
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.users.findOne({ _id: id });
  }

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email });
  }

  findOneWhere(filter: Record<string, unknown>): Promise<UserDocument | null> {
    return this.users.findOne(filter);
  }

  findAll(): Promise<UserDocument[]> {
    return this.users.find().sort({ email: 1 }).toArray();
  }

  page(options: {
    role?: Role;
    q?: string;
    orderBy?: UserOrderBy;
    limit?: number;
    offset?: number;
  }): Promise<UserPage> {
    const filter: Record<string, unknown> = {};
    if (options.role !== undefined) {
      filter.role = options.role;
    }
    if (options.q !== undefined) {
      filter.displayName = anchoredPattern(options.q);
    }
    const limit = clampLimit(options.limit ?? DEFAULT_LIMIT);
    return this.users
      .find(filter)
      .sort(SORT_BY_ORDER[options.orderBy ?? UserOrderBy.EMAIL])
      .skip(Math.max(options.offset ?? 0, 0))
      .limit(limit)
      .toArray()
      .then((users) => ({ users, limit, offset: options.offset ?? 0 }));
  }

  textSearch(
    q: string,
    options: { role?: Role; limit?: number; offset?: number } = {},
  ): Promise<UserDocument[]> {
    const filter: Record<string, unknown> = {
      $text: { $search: q },
    };
    if (options.role !== undefined) {
      filter.role = options.role;
    }
    const limit = Math.min(
      Math.max(options.limit ?? DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    );
    return this.users
      .find(filter)
      .sort({ email: 1 })
      .skip(Math.max(options.offset ?? 0, 0))
      .limit(limit)
      .toArray();
  }

  countByRole(): Promise<{ total: number; admins: number; users: number }> {
    return Promise.all([
      this.users.countDocuments(),
      this.users.countDocuments({ role: Role.ADMIN }),
      this.users.countDocuments({ role: Role.USER }),
    ]).then(([total, admins, users]) => ({ total, admins, users }));
  }

  update(id: string, changes: Record<string, unknown>): Promise<void> {
    return this.users
      .updateOne({ _id: id }, { $set: { ...changes, updatedAt: new Date() } })
      .then(() => undefined);
  }

  insert(users: UserDocument[]): Promise<void> {
    return users.length === 0
      ? Promise.resolve()
      : this.users.insertMany(users).then(() => undefined);
  }

  async recreate(): Promise<void> {
    await this.users.drop().catch((error: unknown) => {
      if ((error as { codeName?: string }).codeName !== 'NamespaceNotFound') {
        throw error;
      }
    });
    await this.users.createIndex({ email: 1 }, { unique: true });

    await this.users.createIndex({ displayName: 'text' });
  }
}

export const PREFERENCE_KEYS: readonly (keyof Preferences)[] = [
  'theme',
  'language',
  'currency',
  'marketingEmails',
];

import { Global, Module } from '@nestjs/common';
import type { Db } from 'mongodb';
import { MONGO_DATABASE, MongoStore } from './mongo.store.js';

export type MongoDatabase = Db;

@Global()
@Module({
  providers: [
    MongoStore,
    {
      provide: MONGO_DATABASE,
      inject: [MongoStore],

      useFactory: (store: MongoStore) => store.open(),
    },
  ],
  exports: [MONGO_DATABASE, MongoStore],
})
export class DatabaseModule {}

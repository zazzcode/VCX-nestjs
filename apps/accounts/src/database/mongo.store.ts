import { BeforeApplicationShutdown, Injectable } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';

export const MONGODB_VERSION = '8.2.6';

export const DATABASE_NAME = 'vcx_accounts';

export const MONGO_DATABASE = 'MONGO_DATABASE';

@Injectable()
export class MongoStore implements BeforeApplicationShutdown {
  private memory?: MongoMemoryServer;
  private client?: MongoClient;
  private opening?: Promise<Db>;

  open(): Promise<Db> {
    this.opening ??= this.start();
    return this.opening;
  }

  async isConnected(): Promise<boolean> {
    const database = await this.open();
    await database.command({ ping: 1 });
    return true;
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.client?.close();
    await this.memory?.stop();
  }

  private async start(): Promise<Db> {
    this.memory = await MongoMemoryServer.create({
      binary: { version: MONGODB_VERSION },
      instance: { ip: '127.0.0.1', dbName: DATABASE_NAME },
    });
    this.client = new MongoClient(this.memory.getUri());
    await this.client.connect();
    return this.client.db(DATABASE_NAME);
  }
}

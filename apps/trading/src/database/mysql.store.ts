import { BeforeApplicationShutdown, Injectable } from '@nestjs/common';
import { createDB } from 'mysql-memory-server';

export const MYSQL_VERSION = '8.4.9';

export const DATABASE_NAME = 'vcx_trading';

export interface MysqlConnection {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

@Injectable()
export class MysqlStore implements BeforeApplicationShutdown {
  private database?: Awaited<ReturnType<typeof createDB>>;
  private opening?: Promise<MysqlConnection>;

  open(): Promise<MysqlConnection> {
    this.opening ??= this.start();
    return this.opening;
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.database?.stop();
  }

  private async start(): Promise<MysqlConnection> {
    this.database = await createDB({
      version: MYSQL_VERSION,
      dbName: DATABASE_NAME,

      xEnabled: 'OFF',
    });
    return {
      host: '127.0.0.1',
      port: this.database.port,
      username: this.database.username,

      password: '',
      database: this.database.dbName,
    };
  }
}

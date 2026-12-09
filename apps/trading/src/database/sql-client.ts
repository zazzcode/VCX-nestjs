import { BeforeApplicationShutdown, Injectable } from '@nestjs/common';
import { createPool, type Pool } from 'mysql2/promise';
import { MysqlStore } from './mysql.store.js';

@Injectable()
export class SqlClient implements BeforeApplicationShutdown {
  private pool?: Promise<Pool>;

  constructor(private readonly store: MysqlStore) {}

  async execute(text: string, values: readonly unknown[]): Promise<unknown[]> {
    const pool = await this.connection();
    const [rows] = await pool.execute(text, [...values]);
    return rows as unknown[];
  }

  private connection(): Promise<Pool> {
    this.pool ??= this.store.open().then((engine) =>
      createPool({
        host: engine.host,
        port: engine.port,
        user: engine.username,
        password: engine.password,
        database: engine.database,
        connectionLimit: 8,
        supportBigNumbers: true,
        bigNumberStrings: true,
        decimalNumbers: false,
      }),
    );
    return this.pool;
  }

  async beforeApplicationShutdown(): Promise<void> {
    const pool = await this.pool?.catch(() => undefined);
    await pool?.end().catch(() => undefined);
  }
}

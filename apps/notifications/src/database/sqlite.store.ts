import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export const DATABASE_NAME = 'vcx_notifications';

@Injectable()
export class SqliteStore {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async isConnected(): Promise<boolean> {
    await this.dataSource.query('SELECT 1');
    return this.dataSource.isInitialized;
  }
}

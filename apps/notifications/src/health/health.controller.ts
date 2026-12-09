import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Public, ServiceToken } from '@vcx/internal-auth';
import { SeedService } from '../seed/seed.service.js';
import { SqliteStore } from '../database/sqlite.store.js';

@Controller('internal')
export class HealthController {
  constructor(
    private readonly store: SqliteStore,
    private readonly seed: SeedService,
  ) {}

  @Public()
  @Get('health')
  async health() {
    return {
      status: 'ok',
      service: 'notifications',
      store: { engine: 'sqlite', connected: await this.store.isConnected() },
    };
  }

  @ServiceToken()
  @HttpCode(200)
  @Post('lab/reset')
  async reset() {
    await this.seed.load();
    return { status: 'ok', service: 'notifications' };
  }
}

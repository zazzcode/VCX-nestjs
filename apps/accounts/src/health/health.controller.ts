import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Public, ServiceToken } from '@vcx/internal-auth';
import { MongoStore } from '../database/mongo.store.js';
import { SeedService } from '../seed/seed.service.js';

@Controller('internal')
export class HealthController {
  constructor(
    private readonly store: MongoStore,
    private readonly seed: SeedService,
  ) {}

  @Public()
  @Get('health')
  async health() {
    return {
      status: 'ok',
      service: 'accounts',
      store: { engine: 'mongodb', connected: await this.store.isConnected() },
    };
  }

  @ServiceToken()
  @HttpCode(200)
  @Post('lab/reset')
  async reset() {
    await this.seed.load();
    return { status: 'ok', service: 'accounts' };
  }
}

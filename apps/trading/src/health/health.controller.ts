import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Public, ServiceToken } from '@vcx/internal-auth';
import { SeedService } from '../seed/seed.service.js';

@Controller('internal')
export class HealthController {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly seed: SeedService,
  ) {}

  @Public()
  @Get('health')
  async health() {
    await this.dataSource.query('SELECT 1');
    return {
      status: 'ok',
      service: 'trading',
      store: { engine: 'mysql', connected: this.dataSource.isInitialized },
    };
  }

  @ServiceToken()
  @HttpCode(200)
  @Post('lab/reset')
  async reset() {
    await this.seed.load();
    return { status: 'ok', service: 'trading' };
  }
}

import { Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { Public } from '@vcx/internal-auth';
import { LabService } from './lab.service.js';

@Controller('api/v1')
export class LabController {
  constructor(private readonly lab: LabService) {}

  @Public()
  @Get('health')
  async health(@Res({ passthrough: true }) response: FastifyReply) {
    const health = await this.lab.health();
    if (health.status !== 'ok') {
      response.status(503);
    }
    return health;
  }

  @Public()
  @HttpCode(200)
  @Post('lab/reset')
  reset() {
    return this.lab.reset();
  }
}

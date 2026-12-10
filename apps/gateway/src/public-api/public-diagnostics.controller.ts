import { Controller, Get, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { FastifyReply } from 'fastify';
import { TickerService } from '../markets/ticker.service.js';

@Controller('api/v1/public')
export class PublicDiagnosticsController {
  constructor(private readonly ticker: TickerService) {}

  @Public()
  @Get('diagnostics')
  async diagnostics(
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<unknown> {
    try {
      return (await this.ticker.ask()).body;
    } catch (error) {
      reply.code(503);
      return {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      };
    }
  }
}

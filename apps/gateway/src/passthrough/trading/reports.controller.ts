import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/reports')
export class ReportsController {
  constructor(private readonly internal: InternalClientService) {}

  @Get()
  list(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/reports',
    );
  }

  @Get('trades.csv')
  tradesCsv(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/reports/trades.csv',
    );
  }

  @Get('trades.json')
  tradesJson(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/reports/trades.json',
    );
  }

  @Get('trades-raw.csv')
  tradesRawCsv(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/reports/trades-raw.csv',
    );
  }

  @Get('file/:name')
  file(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('name') name: string,
  ) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      `/internal/reports/file/${encodeURIComponent(name)}`,
    );
  }

  @Get('files/:name')
  files(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('name') name: string,
  ) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      `/internal/reports/files/${encodeURIComponent(name)}`,
    );
  }

  @Get(':id')
  one(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      `/internal/reports/${encodeURIComponent(id)}`,
    );
  }
}

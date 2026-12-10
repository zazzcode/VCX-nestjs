import { Controller, Param, Patch, Put, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/orders')
export class OrdersController {
  constructor(private readonly internal: InternalClientService) {}

  @Put(':id')
  update(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      `/internal/orders/${encodeURIComponent(id)}`,
    );
  }

  @Patch(':id')
  patch(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      `/internal/orders/${encodeURIComponent(id)}`,
    );
  }
}

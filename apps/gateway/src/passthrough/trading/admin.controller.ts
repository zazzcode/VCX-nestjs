import { Controller, Post, Req, Res } from '@nestjs/common';
import { Roles } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/admin')
export class AdminController {
  constructor(private readonly internal: InternalClientService) {}

  @Roles('ADMIN')
  @Post('deposits')
  deposit(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/admin/deposits',
    );
  }

  @Roles('ADMIN')
  @Post('prices/tick')
  tick(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'trading',
      request,
      reply,
      '/internal/admin/prices/tick',
    );
  }
}

import { Controller, Post, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../internal/internal-client.service.js';
import { forwardTo } from '../passthrough/forwarding.js';

@Controller('api/v1/profile')
export class CookiePreferencesController {
  constructor(private readonly internal: InternalClientService) {}

  @Post('preferences')
  preferences(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/profile',
      'PUT',
    );
  }
}

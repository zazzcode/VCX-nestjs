import { Controller, Get, Req, Res } from '@nestjs/common';
import { Roles } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly internal: InternalClientService) {}

  @Roles('ADMIN')
  @Get()
  list(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/users',
    );
  }

  @Roles('ADMIN')
  @Get('search')
  search(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/users/search',
    );
  }

  @Roles('ADMIN')
  @Get('filter')
  filter(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/users/filter',
    );
  }
}

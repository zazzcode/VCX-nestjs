import { Controller, Get, Post, Req, Res } from '@nestjs/common';
import { Roles } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/admin')
export class AdminUsersController {
  constructor(private readonly internal: InternalClientService) {}

  @Roles('ADMIN')
  @Post('users')
  create(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/admin/users',
    );
  }

  @Roles('ADMIN')
  @Get('users')
  list(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/admin/users',
    );
  }

  @Roles('ADMIN')
  @Get('directory.html')
  directory(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/admin/directory',
    );
  }

  @Roles('ADMIN')
  @Get('users.html')
  usersPage(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/admin/users-html',
    );
  }
}

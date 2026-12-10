import { Controller, Get, Patch, Post, Put, Req, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/profile')
export class ProfileController {
  constructor(private readonly internal: InternalClientService) {}

  @Public()
  @Get('me')
  me(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(this.internal, 'accounts', request, reply, '/internal/me');
  }

  @Put()
  update(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/profile',
    );
  }

  @Patch()
  patch(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/profile',
    );
  }

  @Post('avatar/fetch')
  fetchAvatar(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/profile/avatar/fetch',
    );
  }

  @Post('avatar')
  avatar(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/profile/avatar',
    );
  }
}

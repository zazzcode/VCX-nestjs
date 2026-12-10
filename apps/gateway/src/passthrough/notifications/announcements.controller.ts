import { Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import { Public, Roles } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1')
export class AnnouncementsController {
  constructor(private readonly internal: InternalClientService) {}

  @Public()
  @Get('announcements')
  list(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      '/internal/announcements',
    );
  }

  @Public()
  @Get('announcements/:id/page')
  page(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      `/internal/announcements/${encodeURIComponent(id)}/page`,
    );
  }

  @Public()
  @Get('announcements/:id.html')
  html(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      `/internal/announcements/${encodeURIComponent(id)}/html`,
    );
  }

  @Public()
  @Get('announcements/:id')
  one(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      `/internal/announcements/${encodeURIComponent(id)}`,
    );
  }

  @Roles('ADMIN')
  @Post('admin/announcements')
  create(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      '/internal/announcements',
    );
  }

  @Roles('ADMIN')
  @Post('admin/announcements/notify')
  notify(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      '/internal/announcements/notify',
    );
  }

  @Roles('ADMIN')
  @Post('admin/announcements/send')
  send(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'notifications',
      request,
      reply,
      '/internal/announcements/send',
    );
  }
}

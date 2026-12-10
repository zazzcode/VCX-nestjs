import { Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/profile/documents')
export class DocumentsController {
  constructor(private readonly internal: InternalClientService) {}

  @Post('checked')
  checked(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/documents/checked',
    );
  }

  @Post()
  upload(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/documents',
    );
  }

  @Post('legacy')
  legacy(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/documents/legacy',
    );
  }

  @Get()
  list(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/documents',
    );
  }

  @Get('by-name/:name')
  byName(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('name') name: string,
  ) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      `/internal/documents/by-name/${encodeURIComponent(name)}`,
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
      'accounts',
      request,
      reply,
      `/internal/documents/file/${encodeURIComponent(name)}`,
    );
  }

  @Get('file/:name/view')
  fileView(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('name') name: string,
  ) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      `/internal/documents/file/${encodeURIComponent(name)}/view`,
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
      'accounts',
      request,
      reply,
      `/internal/documents/${encodeURIComponent(id)}`,
    );
  }

  @Get(':id/view')
  view(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      `/internal/documents/${encodeURIComponent(id)}/view`,
    );
  }

  @Get(':id/image')
  image(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
    @Param('id') id: string,
  ) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      `/internal/documents/${encodeURIComponent(id)}/image`,
    );
  }
}

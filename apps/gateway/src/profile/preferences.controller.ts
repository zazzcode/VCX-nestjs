import { Controller, Get, HttpException, Post, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../internal/internal-client.service.js';
import { forwardTo } from '../passthrough/forwarding.js';

const PROFILE_PATH = '/internal/profile';

@Controller('api/v1/profile/preferences')
export class PreferencesController {
  constructor(private readonly internal: InternalClientService) {}

  @Get('csrf')
  issue(@Res({ passthrough: true }) reply: FastifyReply): { token: string } {
    return { token: reply.generateCsrf() };
  }

  @Post('json')
  json(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new HttpException(
        { statusCode: 401, message: 'A bearer token is required' },
        401,
      );
    }
    const contentType = request.headers['content-type'] ?? '';
    if (!contentType.includes('application/json')) {
      throw new HttpException(
        { statusCode: 415, message: 'A JSON body is required' },
        415,
      );
    }
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      PROFILE_PATH,
      'PUT',
    );
  }

  @Post('csrf')
  csrf(
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      PROFILE_PATH,
      'PUT',
    );
  }
}

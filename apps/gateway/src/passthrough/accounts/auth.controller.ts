import { Controller, Get, Post, Req, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { InternalClientService } from '../../internal/internal-client.service.js';
import { forwardTo } from '../forwarding.js';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly internal: InternalClientService) {}

  @Public()
  @Post('sign-in')
  signIn(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/typed',
    );
  }

  @Public()
  @Get('public-key')
  publicKey(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/public-key',
    );
  }

  @Public()
  @Post('session')
  session(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/signed',
    );
  }

  @Post('introspect')
  introspect(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/introspect',
    );
  }

  @Post('sign-out')
  signOut(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/revoke',
    );
  }

  @Public()
  @Post('resume')
  resume(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/resume',
    );
  }

  @Public()
  @Get('whoami')
  whoami(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/decoded',
    );
  }

  @Public()
  @Post('login')
  login(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions',
    );
  }

  @Public()
  @Post('token')
  token(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/token',
    );
  }

  @Public()
  @Post('remember')
  remember(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/remember',
    );
  }

  @Public()
  @Post('refresh')
  refresh(@Req() request: FastifyRequest, @Res() reply: FastifyReply) {
    return forwardTo(
      this.internal,
      'accounts',
      request,
      reply,
      '/internal/sessions/resume-legacy',
    );
  }
}

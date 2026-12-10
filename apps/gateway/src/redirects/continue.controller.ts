import { Controller, Get, Query, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { Environment } from '../config/environment.js';

const FIXED_LANDING_PATH = '/api/v1/status';

@Controller('api/v1/auth')
export class ContinueController {
  constructor(private readonly environment: Environment) {}

  @Get('continue')
  continue(@Res() reply: FastifyReply): void {
    void reply.redirect(FIXED_LANDING_PATH, 302);
  }

  @Get('continue-allowlisted')
  continueAllowlisted(
    @Query('next') next = '',
    @Res() reply: FastifyReply,
  ): void {
    void reply.redirect(
      allowlisted(next, this.environment) ?? FIXED_LANDING_PATH,
      302,
    );
  }
}

function allowlisted(
  next: string,
  environment: Environment,
): string | undefined {
  const allowed = Environment.originsOf(environment.REDIRECT_ORIGINS);
  try {
    const target = new URL(next, 'http://127.0.0.1');
    return allowed.includes(target.origin) ? target.toString() : undefined;
  } catch {
    return undefined;
  }
}

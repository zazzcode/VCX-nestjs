import { Injectable, Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { HttpAdapterHost } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JWT_SECRET } from '@vcx/internal-auth';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

const RATE_LIMITED_SIGN_IN = '/internal/sessions/typed';
const SIGN_IN_LIMIT = { max: 10, timeWindow: '1 minute', ban: -1 } as const;

interface RateLimitedFastify extends FastifyInstance {
  rateLimit: (
    options: unknown,
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
}

const typedSignInLimiter = fp(async (instance: FastifyInstance) => {
  const fastify = instance as RateLimitedFastify;
  const limit = fastify.rateLimit(SIGN_IN_LIMIT);
  instance.addHook('onRequest', async (request, reply) => {
    if (request.routeOptions?.url !== RATE_LIMITED_SIGN_IN) {
      return;
    }
    try {
      await limit(request, reply);
    } catch (error) {
      const statusCode =
        typeof (error as { statusCode?: number }).statusCode === 'number'
          ? (error as { statusCode: number }).statusCode
          : 429;
      reply.code(statusCode).send({
        statusCode,
        error: 'Too Many Requests',
        message: (error as Error).message,
      });
    }
  });
});

@Injectable()
export class PlatformPlugins {
  constructor(host: HttpAdapterHost, config: ConfigService) {
    const fastify = host.httpAdapter?.getInstance();
    if (!fastify) {
      return;
    }

    fastify.register(cookie, {
      secret: config.getOrThrow<string>(JWT_SECRET),
    });
    fastify.register(multipart, { attachFieldsToBody: false });
    fastify.register(rateLimit, { global: false });
    fastify.register(typedSignInLimiter);
  }
}

@Module({
  providers: [
    PlatformPlugins,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    },
  ],
})
export class PlatformModule {}

import cookie from '@fastify/cookie';
import csrfProtection from '@fastify/csrf-protection';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { HttpStatus } from '@nestjs/common';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Environment } from '../config/environment.js';

const PUBLIC_PREFIX = '/api/v1/public';

const CSRF_PATH = '/api/v1/profile/preferences/csrf';

const SIGN_IN_PATH = '/api/v1/auth/sign-in';

const SIGN_IN_MAX = 10;

const SECURITY_HEADERS: readonly string[] = [
  'content-security-policy',
  'cross-origin-embedder-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
  'referrer-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-dns-prefetch-control',
  'x-download-options',
  'x-frame-options',
  'x-permitted-cross-domain-policies',
  'x-xss-protection',
];

function pathOf(request: FastifyRequest): string {
  return request.url.split('?')[0] ?? request.url;
}

async function publicScope(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  if (!pathOf(request).startsWith(PUBLIC_PREFIX)) {
    return;
  }

  for (const name of SECURITY_HEADERS) {
    reply.removeHeader(name);
  }
  const origin = request.headers.origin;
  if (typeof origin === 'string') {
    reply.header('access-control-allow-origin', origin);
    reply.header('access-control-allow-credentials', 'true');
    reply.header('vary', 'Origin');
    const asked = request.headers['access-control-request-headers'];
    if (typeof asked === 'string') {
      reply.header('access-control-allow-headers', asked);
    }
  }
  if (request.method === 'OPTIONS') {
    reply.header('access-control-allow-methods', 'GET, POST, OPTIONS');
    await reply.code(204).send();
  }
}

export async function registerEdge(app: NestFastifyApplication): Promise<void> {
  const environment = app.get(Environment);
  const fastify = app.getHttpAdapter().getInstance() as FastifyInstance;

  await app.register(helmet);

  fastify.addContentTypeParser(
    '*',
    { parseAs: 'buffer' },
    (_request, body, done) => done(null, body),
  );

  fastify.addHook('onRequest', publicScope);

  await app.register(cookie, { secret: environment.JWT_SECRET });
  await app.register(csrfProtection, {
    cookieKey: '_csrf',
    cookieOpts: {
      path: '/',
      sameSite: 'strict',
      httpOnly: true,
      signed: true,
    },
  });
  fastify.addHook('onRequest', async (request, reply) => {
    if (pathOf(request) !== CSRF_PATH || request.method === 'GET') {
      return;
    }
    await new Promise<void>((resolve) =>
      fastify.csrfProtection(request, reply, resolve),
    );
    if (reply.sent) {
      return reply;
    }
  });

  await app.register(rateLimit, { global: false });

  const limitSignIn = (
    fastify.rateLimit as unknown as (options: {
      max: number;
      timeWindow: number;
    }) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
  )({
    max: SIGN_IN_MAX,
    timeWindow: 60_000,
  });
  fastify.addHook('onRequest', async (request, reply) => {
    if (pathOf(request) !== SIGN_IN_PATH || request.method !== 'POST') {
      return;
    }
    try {
      await limitSignIn(request, reply);
    } catch (error) {
      const status =
        (error as { statusCode?: number }).statusCode ??
        HttpStatus.TOO_MANY_REQUESTS;
      return reply.code(status).send({
        statusCode: status,
        error: 'Too Many Requests',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    if (reply.sent) {
      return reply;
    }
  });
}

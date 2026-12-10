import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ServiceName } from '@vcx/config';
import type { InternalClientService } from '../internal/internal-client.service.js';

const CALLER_HEADERS: readonly string[] = [
  'authorization',
  'cookie',

  'x-user-id',
];

function callerHeaders(request: FastifyRequest): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const name of CALLER_HEADERS) {
    const value = request.headers[name];
    if (typeof value === 'string') {
      headers[name] = value;
    }
  }
  return headers;
}

function rawQueryOf(request: FastifyRequest): string | undefined {
  const index = request.url.indexOf('?');
  return index === -1 ? undefined : request.url.slice(index + 1);
}

export async function forwardTo(
  internal: InternalClientService,
  service: ServiceName,
  request: FastifyRequest,
  reply: FastifyReply,
  path: string,
  method: string = request.method,
): Promise<void> {
  const answer = await internal.forward(service, method, path, {
    rawQuery: rawQueryOf(request),
    body: request.body as unknown,
    contentType: request.headers['content-type'],
    headers: callerHeaders(request),
  });
  if (answer.contentType) {
    void reply.header('content-type', answer.contentType);
  }
  for (const [name, value] of Object.entries(answer.headers)) {
    void reply.header(name, value);
  }
  void reply.code(answer.status).send(answer.body);
}

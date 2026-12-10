import type { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { SESSION_COOKIE, type TokenPayload } from './token.js';

export interface AuthenticatedHeaders {
  authorization?: string;
  cookie?: string;
  'x-internal-token'?: string;
}

export interface AuthenticatedRequest {
  headers: AuthenticatedHeaders;
  user?: TokenPayload;
}

export function requestOf(context: ExecutionContext): AuthenticatedRequest {
  if ((context.getType() as string) === 'graphql') {
    return GqlExecutionContext.create(context).getContext<{
      req: AuthenticatedRequest;
    }>().req;
  }
  return context.switchToHttp().getRequest<AuthenticatedRequest>();
}

export function accessTokenOf(
  request: AuthenticatedRequest,
): string | undefined {
  const [scheme, ...rest] = (request.headers.authorization ?? '')
    .trim()
    .split(/\s+/);
  if (scheme?.toLowerCase() === 'bearer' && rest.length > 0) {
    return rest.join(' ');
  }
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (
      separator !== -1 &&
      part.slice(0, separator).trim() === SESSION_COOKIE
    ) {
      return decoded(part.slice(separator + 1).trim());
    }
  }
  return undefined;
}

export function serviceTokenOf(
  request: AuthenticatedRequest,
): string | undefined {
  return request.headers['x-internal-token'];
}

function decoded(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { requestOf } from './request.js';
import type { Role, TokenPayload } from './token.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const SERVICE_TOKEN_KEY = 'serviceToken';

export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_KEY, true);

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const ServiceToken = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SERVICE_TOKEN_KEY, true);

function requireUser(context: ExecutionContext): TokenPayload {
  const user = requestOf(context).user;
  if (!user) {
    throw new UnauthorizedException('This operation needs a signed-in caller');
  }
  return user;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): TokenPayload =>
    requireUser(context),
);

export const UserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    requireUser(context).sub,
);

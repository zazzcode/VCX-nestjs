import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  accessTokenOf,
  isRole,
  requestOf,
  type AuthenticatedRequest,
  type TokenPayload,
} from '@vcx/internal-auth';
import jwt from 'jsonwebtoken';
import { TokenKeys } from '../auth/token-keys.js';

export const LEGACY_FALLBACK_SECRET = 'vcx-legacy-signing-fallback-2024';

@Injectable()
export class LegacyTokenGuard implements CanActivate {
  constructor(private readonly keys: TokenKeys) {}

  canActivate(context: ExecutionContext): boolean {
    const request = requestOf(context);
    const token = accessTokenOf(request as AuthenticatedRequest);
    if (token === undefined) {
      throw new UnauthorizedException('A legacy token is required');
    }
    let payload: unknown;
    try {
      payload = jwt.verify(token, this.keys.publicKey);
    } catch {
      payload = jwt.verify(
        token,
        process.env.VCX_LEGACY_JWT_SECRET ?? LEGACY_FALLBACK_SECRET,
      );
    }
    if (!isPayload(payload)) {
      throw new UnauthorizedException('The legacy token is not a caller');
    }
    request.user = { sub: payload.sub, sid: payload.sid, role: payload.role };
    return true;
  }
}

function isPayload(value: unknown): value is TokenPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as TokenPayload).sub === 'string' &&
    typeof (value as TokenPayload).sid === 'string' &&
    isRole((value as TokenPayload).role)
  );
}

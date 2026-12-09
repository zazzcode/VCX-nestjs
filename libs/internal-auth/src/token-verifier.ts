import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { accessTokenOf, type AuthenticatedRequest } from './request.js';
import { isRole, type TokenPayload } from './token.js';

@Injectable()
export class TokenVerifier {
  constructor(private readonly jwt: JwtService) {}

  async callerOf(
    request: AuthenticatedRequest,
  ): Promise<TokenPayload | undefined> {
    const token = accessTokenOf(request);
    if (token === undefined) {
      return undefined;
    }
    try {
      const payload = await this.jwt.verifyAsync<TokenPayload>(token, {
        algorithms: ['HS256'],
      });
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.sid !== 'string' ||
        !isRole(payload.role)
      ) {
        return undefined;
      }
      const caller: TokenPayload = {
        sub: payload.sub,
        sid: payload.sid,
        role: payload.role,
      };
      request.user = caller;
      return caller;
    } catch {
      return undefined;
    }
  }
}

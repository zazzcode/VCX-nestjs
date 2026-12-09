import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY, requestOf } from '@vcx/internal-auth';
import { SessionsService } from './sessions.service.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    const caller = requestOf(context).user;
    if (!caller) {
      return true;
    }
    const session = await this.sessions.byId(caller.sid);
    if (session?.revokedAt) {
      throw new UnauthorizedException('The session was revoked');
    }
    return true;
  }
}

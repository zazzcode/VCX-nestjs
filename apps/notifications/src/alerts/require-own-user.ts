import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { TokenPayload } from '@vcx/internal-auth';

export function requireOwnUser(
  caller: TokenPayload | undefined,
  userId: string,
): void {
  if (caller === undefined) {
    throw new UnauthorizedException(
      "These fields are answered for the caller's own user, or by an administrator",
    );
  }
  if (caller.sub !== userId && caller.role !== 'ADMIN') {
    throw new ForbiddenException(
      "These fields are answered for the caller's own user, or by an administrator",
    );
  }
}

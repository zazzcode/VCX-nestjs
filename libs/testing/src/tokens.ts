import { randomBytes } from 'node:crypto';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { TOKEN_LIFETIME, type Role } from '@vcx/internal-auth';

export function runSecret(): string {
  return randomBytes(32).toString('hex');
}

export function sessionToken(
  secret: string,
  claims: { sub: string; sid: string; role: Role },
  options: { expiresIn?: JwtSignOptions['expiresIn'] } = {},
): string {
  return new JwtService({ secret }).sign(claims, {
    algorithm: 'HS256',
    expiresIn: options.expiresIn ?? TOKEN_LIFETIME,
  });
}

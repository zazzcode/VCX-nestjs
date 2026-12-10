export type Role = 'ADMIN' | 'USER';

const ROLES: readonly Role[] = ['ADMIN', 'USER'];

export interface TokenPayload {
  sub: string;
  sid: string;
  role: Role;
}

export const TOKEN_LIFETIME = '12h';

export const JWT_SECRET = 'JWT_SECRET';
export const INTERNAL_SERVICE_TOKEN = 'INTERNAL_SERVICE_TOKEN';

export const SESSION_COOKIE = 'vcx_session';

export const SERVICE_TOKEN_HEADER = 'x-internal-token';

export function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role);
}

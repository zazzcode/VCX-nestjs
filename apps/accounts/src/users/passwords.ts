import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

export function scryptHash(password: string): string {
  return scryptWithSalt(password, randomBytes(16).toString('hex'));
}

export function scryptWithSalt(password: string, salt: string): string {
  const { N, r, p, keylen } = SCRYPT;
  const hash = scryptSync(password, salt, keylen, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt}$${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith('$sha1$')) {
    return sameHex(sha1Hex(password), stored.slice('$sha1$'.length));
  }
  const [scheme, N, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt') {
    return false;
  }
  const computed = scryptSync(password, salt, SCRYPT.keylen, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return sameHex(computed.toString('hex'), hash);
}

export function sha1Hex(value: string): string {
  return createHash('sha1').update(value).digest('hex');
}

function sameHex(given: string, expected: string): boolean {
  const a = Buffer.from(given, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

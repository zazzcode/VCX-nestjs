import { createHmac, timingSafeEqual } from 'node:crypto';

export const SIGNATURE_HEADER = 'x-vcx-signature';

const KEY_DERIVATION_TEXT = 'vcx/webhook-signature';

export function deriveSignatureKey(jwtSecret: string): Buffer {
  return createHmac('sha256', jwtSecret).update(KEY_DERIVATION_TEXT).digest();
}

export function signatureFor(body: string, key: Buffer): string {
  return `sha256=${createHmac('sha256', key).update(body).digest('hex')}`;
}

export function verifySignature(
  body: string,
  header: string,
  key: Buffer,
): boolean {
  const expected = Buffer.from(signatureFor(body, key));
  const presented = Buffer.from(header);
  return (
    expected.length === presented.length && timingSafeEqual(expected, presented)
  );
}

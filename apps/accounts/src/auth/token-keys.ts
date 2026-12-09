import { Injectable } from '@nestjs/common';
import { generateKeyPairSync } from 'node:crypto';

@Injectable()
export class TokenKeys {
  readonly publicKey: string;

  constructor() {
    const { publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
    });
    this.publicKey = publicKey
      .export({ type: 'spki', format: 'der' })
      .toString('base64');
  }
}

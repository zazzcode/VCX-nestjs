import { Injectable } from '@nestjs/common';
import fetch from 'node-fetch';
import { Environment } from '../config/environment.js';

const TIMEOUT_MS = 3_000;

export type AvatarRefusal = 'not-allowlisted' | 'redirect' | 'not-served';

export type AvatarFetch =
  | { ok: true; status: number }
  | { ok: false; reason: AvatarRefusal; status?: number };

@Injectable()
export class AvatarClient {
  constructor(private readonly environment: Environment) {}

  async fetch(url: string): Promise<AvatarFetch> {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, reason: 'not-allowlisted' };
    }

    if (!this.environment.avatarOrigins.includes(parsed.origin)) {
      return { ok: false, reason: 'not-allowlisted' };
    }
    try {
      const response = await fetch(url, {
        redirect: 'manual',
        timeout: TIMEOUT_MS,
      });
      if (response.ok) {
        return { ok: true, status: response.status };
      }

      return {
        ok: false,
        status: response.status,
        reason: response.status < 400 ? 'redirect' : 'not-served',
      };
    } catch {
      return { ok: false, reason: 'not-served' };
    }
  }
}

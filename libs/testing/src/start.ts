import { INestApplication, Type } from '@nestjs/common';
import type { NestApplicationOptions } from '@nestjs/common';
import { AbstractHttpAdapter, NestFactory } from '@nestjs/core';
import { LOOPBACK_HOST, assertLoopbackListener } from '@vcx/config';
import type { Server } from 'node:http';
import {
  assertFootprintGone,
  databaseFootprint,
  type DatabaseFootprint,
} from './database-footprint.js';
import { waitForHealth } from './request.js';

export const HEALTH_PATH = '/internal/health';

export const GATEWAY_HEALTH_PATH = '/api/v1/health';

export interface ServiceOptions {
  module: Type<unknown>;

  adapter: () => AbstractHttpAdapter;
  port: number;

  applicationOptions?: Omit<NestApplicationOptions, 'logger' | 'abortOnError'>;
}

export interface ServiceHandle {
  readonly app: INestApplication;
  readonly port: number;
  readonly url: string;

  receivedHttpVersions(): readonly string[];

  stop(): Promise<void>;
}

export async function startService(
  options: ServiceOptions,
): Promise<ServiceHandle> {
  const before = await databaseFootprint();
  const healthPath = options.port === 3000 ? GATEWAY_HEALTH_PATH : HEALTH_PATH;
  return startOne(options, healthPath, before);
}

async function startOne(
  options: ServiceOptions,
  healthPath: string,
  before: DatabaseFootprint,
): Promise<ServiceHandle> {
  const app = await NestFactory.create(options.module, options.adapter(), {
    logger: ['error', 'warn'],
    abortOnError: false,
    ...options.applicationOptions,
  });
  const received: string[] = [];
  const server: Server = app.getHttpServer();
  server.on('request', (request) => {
    received.push(request.httpVersion);
  });
  const url = `http://${LOOPBACK_HOST}:${options.port}`;

  try {
    await app.listen(options.port, LOOPBACK_HOST);
    assertLoopbackListener(server.address());
    await waitForHealth(`${url}${healthPath}`);
  } catch (error) {
    await app.close();
    throw error;
  }
  return {
    app,
    port: options.port,
    url,
    receivedHttpVersions: () => [...received],
    stop: async () => {
      await app.close();
      await assertFootprintGone(before);
    },
  };
}

import 'reflect-metadata';
import { AuthModule } from '@vcx/internal-auth';
import { EnvironmentModule } from '@vcx/config';
import { Http2Module } from '@vcx/http2';
import { runSecret } from '@vcx/testing';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { Environment } from '../../src/config/environment.js';
import { EdgeModule } from '../../src/edge/edge.module.js';
import { registerEdge } from '../../src/edge/edge.js';
import { InternalModule } from '../../src/internal/internal.module.js';
import { MarketsModule } from '../../src/markets/markets.module.js';

// The tickers when the trading service is gone: the edge masks the failure
// and leaks nothing of it.

function secrets(): void {
  process.env.JWT_SECRET = runSecret();
  process.env.INTERNAL_SERVICE_TOKEN = runSecret();
  process.env.PARTNER_ORIGINS = 'http://127.0.0.1:4021';
  process.env.REDIRECT_ORIGINS = 'http://127.0.0.1:4021';
}

async function startApp(
  imports: Parameters<typeof Test.createTestingModule>[0]['imports'],
): Promise<NestFastifyApplication> {
  const app = (
    await Test.createTestingModule({ imports }).compile()
  ).createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await registerEdge(app);
  await app.init();
  return app;
}

describe('the tickers when the trading service is gone', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    secrets();
    // Nobody listens on port 1: the closest a test gets to a service that is not running.
    process.env.TRADING_PORT = '1';
    app = await startApp([
      EnvironmentModule.forRoot(Environment),
      AuthModule,
      Http2Module,
      InternalModule,
      EdgeModule,
      MarketsModule,
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  test('the markets ticker masks the failure', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/markets/ticker',
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      message: 'the ticker is unavailable',
    });
  });

  test('the partner ticker answers a request id and nothing of the failure', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/partner/ticker',
    });

    expect(response.statusCode).toBe(503);
    const body = response.json();
    expect(body.error).toBe('the ticker is unavailable');
    expect(body.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(response.body).not.toContain('stack');
  });
});

import 'reflect-metadata';
import {
  LOOPBACK_HOST,
  assertLoopbackListener,
  stopOnSignal,
} from '@vcx/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { Environment } from './config/environment.js';
import { registerEdge } from './edge/edge.js';
import { OpenapiService } from './openapi/openapi.service.js';

const adapter = new FastifyAdapter();

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    adapter,
  );
  stopOnSignal(app);

  await registerEdge(app);

  app.get(OpenapiService).buildFor(app);
  await app.listen(app.get(Environment).GATEWAY_PORT, LOOPBACK_HOST);
  assertLoopbackListener(app.getHttpServer().address());
}
await bootstrap();

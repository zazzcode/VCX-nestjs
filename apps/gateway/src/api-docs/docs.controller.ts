import { Controller, Get, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { FastifyReply } from 'fastify';
import { OpenapiService } from '../openapi/openapi.service.js';

@Controller()
export class DocsController {
  constructor(private readonly openapi: OpenapiService) {}

  @Public()
  @Get('docs')
  index(@Res({ passthrough: true }) reply: FastifyReply): string {
    reply.header('content-type', 'text/html; charset=utf-8');
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <title>VCX API</title>
  </head>
  <body>
    <h1>VCX API</h1>
    <p>The API document of the gateway is <a href="/docs/json">here</a>.</p>
  </body>
</html>
`;
  }

  @Public()
  @Get('docs/json')
  document() {
    return this.openapi.read();
  }
}

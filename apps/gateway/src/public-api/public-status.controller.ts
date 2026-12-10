import { Controller, Get, Query, Res } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import type { FastifyReply } from 'fastify';

@Controller('api/v1/public')
export class PublicStatusController {
  @Public()
  @Get('status')
  page(
    @Query('name') name = 'visitor',
    @Res({ passthrough: true }) reply: FastifyReply,
  ): string {
    reply.header('content-type', 'text/html; charset=utf-8');
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <title>VCX status</title>
  </head>
  <body>
    <h1>VCX status</h1>
    <p>ok — the gateway is up.</p>
    <p>Hello, ${name}.</p>
  </body>
</html>
`;
  }
}

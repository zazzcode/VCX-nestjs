import { Controller, Get, Param, Res } from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import type { FastifyReply } from 'fastify';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { REPORTS_DIRECTORY } from './reports.service.js';

@Controller('internal/reports')
export class ReportsFilesController {
  @Get('files/:name')
  async file(
    @UserId() caller: string,
    @Param('name') name: string,
    @Res() reply: FastifyReply,
  ) {
    const contents = await readFile(join(REPORTS_DIRECTORY, name));
    reply.header('content-type', 'application/octet-stream').send(contents);
  }
}

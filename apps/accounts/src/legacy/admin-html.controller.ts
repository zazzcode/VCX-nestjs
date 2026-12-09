import { Controller, Get, Injectable } from '@nestjs/common';
import { Roles } from '@vcx/internal-auth';
import type { FastifyReply } from 'fastify';
import { Res } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';

@Injectable()
@Roles('ADMIN')
@Controller('internal/admin')
export class AdminHtmlController {
  constructor(private readonly users: UsersService) {}

  @Get('users-html')
  async usersHtml(@Res({ passthrough: true }) reply: FastifyReply) {
    const users = await this.users.all();

    const rows = users
      .map(
        (user) => `<tr><td>${user.displayName}</td><td>${user.email}</td></tr>`,
      )
      .join('');
    reply.header('content-type', 'text/html');
    return `<!DOCTYPE html><html><body><table>${rows}</table></body></html>`;
  }
}

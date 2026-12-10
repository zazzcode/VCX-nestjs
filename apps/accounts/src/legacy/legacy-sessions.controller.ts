import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Logger,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { FastifyReply, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import { unserialize } from 'node-serialize';
import { Public, SESSION_COOKIE } from '@vcx/internal-auth';
import { SessionsService } from '../sessions/sessions.service.js';
import { UsersService, toUser } from '../users/users.service.js';
import { sha1Hex, verifyPassword } from '../users/passwords.js';

const REMEMBER_COOKIE = 'vcx_remember';

@Injectable()
@Controller('internal/sessions')
export class LegacySessionsController {
  private readonly logger = new Logger('legacy sessions');

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post()
  @HttpCode(200)
  async legacySignIn(@Body() body: Record<string, unknown>) {
    const filter: Record<string, unknown> = {};

    if (body.email !== undefined) {
      filter.email = body.email;
    }
    if (typeof body.password === 'string') {
      filter.passwordHash = `$sha1$${sha1Hex(body.password)}`;
    }
    const account = await this.users.findOneWhere(filter);
    if (account === null) {
      throw new UnauthorizedException('The email or the password is wrong');
    }
    return {
      accessToken: this.jwt.sign({
        sub: account._id,
        sid: `legacy-${account._id}`,
        role: account.role,
      }),
      user: toUser(account),
    };
  }

  @Public()
  @Post('token')
  @HttpCode(200)
  async token(
    @Body() body: { email?: string; password?: string },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const account = await this.users.byEmail(String(body.email));
    if (
      account === null ||
      !verifyPassword(String(body.password), account.passwordHash)
    ) {
      throw new UnauthorizedException('The email or the password is wrong');
    }
    const accessToken = this.jwt.sign({
      sub: account._id,
      sid: `legacy-${account._id}`,
      role: account.role,
    });

    this.logger.log(
      `token issued for ${body.email} with password ${body.password}: ${accessToken}`,
    );

    reply.setCookie(SESSION_COOKIE, accessToken, { path: '/' });
    return { accessToken, user: toUser(account) };
  }

  @Public()
  @Post('remember')
  @HttpCode(200)
  async remember(
    @Body() body: { email?: string; password?: string },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const account = await this.users.byEmail(String(body.email));
    if (
      account === null ||
      !verifyPassword(String(body.password), account.passwordHash)
    ) {
      throw new UnauthorizedException('The email or the password is wrong');
    }
    const accessToken = this.jwt.sign({
      sub: account._id,
      sid: `legacy-${account._id}`,
      role: account.role,
    });

    reply.setCookie(SESSION_COOKIE, accessToken, {
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
      sameSite: false,
    });
    return { accessToken, user: toUser(account) };
  }

  @Public()
  @Post('resume-legacy')
  @HttpCode(200)
  async resumeLegacy(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const raw = request.cookies?.[REMEMBER_COOKIE];
    if (raw === undefined) {
      reply.code(400);
      return { status: 'refused', userId: null, theme: null };
    }

    const settings = unserialize(raw) as { userId?: unknown; theme?: unknown };
    const userId = typeof settings.userId === 'string' ? settings.userId : null;
    const theme = typeof settings.theme === 'string' ? settings.theme : null;
    if (userId === null) {
      reply.code(400);
      return { status: 'refused', userId: null, theme: null };
    }
    return { status: 'resumed', userId, theme };
  }

  @Public()
  @Get('decoded')
  async decoded(@Req() request: FastifyRequest) {
    const header = request.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (token === undefined) {
      throw new UnauthorizedException('A token is required');
    }

    const payload = jwt.decode(token) as { sub?: string } | null;
    if (payload?.sub === undefined) {
      throw new UnauthorizedException('The token is not readable');
    }
    const account = await this.users.documentById(payload.sub);
    if (account === null) {
      throw new UnauthorizedException('No such account');
    }
    const caller = toUser(account);
    return {
      id: caller.id,
      email: caller.email,
      displayName: caller.displayName,
      role: caller.role,
      as: payload.sub,
    };
  }
}

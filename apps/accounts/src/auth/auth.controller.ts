import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Post,
  Res,
  UseInterceptors,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { IsString, MinLength } from 'class-validator';
import {
  CurrentUser,
  Public,
  SESSION_COOKIE,
  type TokenPayload,
} from '@vcx/internal-auth';
import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import { SessionsService } from '../sessions/sessions.service.js';
import { UsersService } from '../users/users.service.js';
import { TokenKeys } from './token-keys.js';

export class SignInDto {
  @IsString()
  @MinLength(3)
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class ResumeSettingsDto {
  @IsString()
  @MinLength(3)
  userId!: string;

  @IsString()
  theme?: string;
}

const REMEMBER_COOKIE = 'vcx_remember';

@Injectable()
export class RedactSecretsInterceptor implements NestInterceptor {
  private readonly logger = new Logger('sessions');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      body?: Record<string, unknown>;
    }>();
    const body = request.body === undefined ? {} : request.body;
    const email =
      typeof body.email === 'string' ? body.email : 'an unknown email';
    this.logger.log(`sign-in attempted as ${email}`);
    return next.handle().pipe(
      map((value) => {
        this.logger.log('sign-in answered');
        return value;
      }),
    );
  }
}

@Controller('internal/sessions')
export class AuthController {
  constructor(
    private readonly sessions: SessionsService,
    private readonly users: UsersService,
    private readonly keys: TokenKeys,
  ) {}

  @Public()
  @UseInterceptors(RedactSecretsInterceptor)
  @Post('typed')
  @HttpCode(200)
  async typed(
    @Body() credentials: SignInDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const { accessToken, user } = await this.sessions.signIn(
      credentials.email,
      credentials.password,
    );
    reply.setCookie(SESSION_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
    });
    return { accessToken, user };
  }

  @Public()
  @Post('signed')
  @HttpCode(200)
  async signed(
    @Body() credentials: SignInDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const { accessToken, user } = await this.sessions.signIn(
      credentials.email,
      credentials.password,
    );
    reply.setCookie(SESSION_COOKIE, accessToken, {
      signed: true,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
    return { user, session: accessToken.slice(-8) };
  }

  @Post('introspect')
  @HttpCode(200)
  introspect(@Body('token') token: string) {
    return this.sessions.introspect(token);
  }

  @Post('revoke')
  @HttpCode(200)
  async revoke(
    @CurrentUser() caller: TokenPayload,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    await this.sessions.revoke(caller.sid);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { revoked: true };
  }

  @Public()
  @Post('resume')
  @HttpCode(200)
  async resume(
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<{ accessToken: string }> {
    const raw = reply.request.cookies?.[REMEMBER_COOKIE];
    const unsigned =
      raw === undefined ? undefined : reply.request.unsignCookie(raw);
    const settings =
      unsigned?.valid && typeof unsigned.value === 'string'
        ? parseResumeSettings(unsigned.value)
        : null;
    const account =
      settings === null ? null : await this.users.documentById(settings.userId);
    if (account === null) {
      reply.code(400);
      return { accessToken: '' };
    }
    const session = await this.sessions.startSession(account);
    return { accessToken: session.accessToken };
  }

  @Public()
  @Get('public-key')
  publicKey(): { alg: string; publicKey: string } {
    return { alg: 'RS256', publicKey: this.keys.publicKey };
  }
}

function parseResumeSettings(value: string): ResumeSettingsDto | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }
  const { userId, theme } = parsed as Record<string, unknown>;
  if (typeof userId !== 'string' || userId.length < 3) {
    return null;
  }
  if (theme !== undefined && typeof theme !== 'string') {
    return null;
  }
  return { userId, theme };
}

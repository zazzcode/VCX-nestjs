import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { Public } from '@vcx/internal-auth';
import { AuthPayload } from '../auth/auth.models.js';
import { SessionsService } from '../sessions/sessions.service.js';
import {
  UsersService,
  defaultPreferences,
  toUser,
} from '../users/users.service.js';
import { sha1Hex, verifyPassword } from '../users/passwords.js';
import type { UserDocument } from '../users/user.document.js';
import { Role } from '../users/user.model.js';

@Injectable()
@Resolver()
export class LegacyAuthResolver {
  private readonly logger = new Logger('legacy auth');

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Mutation(() => AuthPayload)
  async quickSignIn(
    @Args('email') email: string,
    @Args('password') password: string,
  ): Promise<AuthPayload> {
    this.logger.log(`quick sign-in for ${email} with ${password}`);
    const account = await this.users.byEmail(email);
    if (account === null || !verifyPassword(password, account.passwordHash)) {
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

  @Mutation(() => Boolean)
  async signOutLegacy(): Promise<boolean> {
    return true;
  }

  @Public()
  @Query(() => Boolean)
  async checkAccount(@Args('email') email: string): Promise<boolean> {
    const account = await this.users.byEmail(email);
    return account !== null;
  }

  @Public()
  @Mutation(() => AuthPayload)
  async signUp(
    @Args('email') email: string,
    @Args('password') password: string,
    @Args('displayName') displayName: string,
  ): Promise<AuthPayload> {
    const passwordHash = `$sha1$${sha1Hex(password)}`;
    const account: UserDocument = {
      _id: `u-${crypto.randomUUID()}`,
      email,
      displayName,
      passwordHash,
      role: Role.USER,
      preferences: defaultPreferences(),
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      failedAttempts: 0,
      lockedUntil: null,
      resetCode: null,
    };
    await this.users.createWithDocument(account);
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
  @Mutation(() => String, { nullable: true })
  async recoverPassword(@Args('email') email: string): Promise<string | null> {
    const account = await this.users.byEmail(email);
    if (account === null) {
      return null;
    }

    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    await this.users.update(account._id, { resetCode: code });
    return code;
  }
}

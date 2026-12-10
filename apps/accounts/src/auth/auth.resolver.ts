import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CurrentUser,
  Public,
  Roles,
  type TokenPayload,
} from '@vcx/internal-auth';
import { AuthPayload, Session } from './auth.models.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { UsersService, toUser } from '../users/users.service.js';
import { User } from '../users/user.model.js';

@Resolver()
export class AuthResolver {
  constructor(
    private readonly sessions: SessionsService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Mutation(() => AuthPayload)
  signIn(
    @Args('email') email: string,
    @Args('password') password: string,
  ): Promise<AuthPayload> {
    return this.sessions.signIn(email, password);
  }

  @Query(() => User, { name: 'me' })
  async me(@CurrentUser() caller: TokenPayload) {
    const account = await this.users.documentById(caller.sub);
    if (account === null) {
      throw new Error('No such account');
    }
    return toUser(account);
  }

  @Query(() => Session, { nullable: true })
  async sessionInfo(
    @CurrentUser() caller: TokenPayload,
  ): Promise<Session | null> {
    return toSession(await this.sessions.byId(caller.sid));
  }

  @Query(() => [Session], { name: 'sessions' })
  async sessionsOf(@CurrentUser() caller: TokenPayload): Promise<Session[]> {
    return (await this.sessions.ofUser(caller.sub))
      .map(toSession)
      .filter((session): session is Session => session !== null);
  }

  @Mutation(() => Boolean)
  async signOut(@CurrentUser() caller: TokenPayload): Promise<boolean> {
    await this.sessions.revoke(caller.sid);
    return true;
  }

  @Mutation(() => Boolean)
  async deleteSession(
    @CurrentUser() caller: TokenPayload,
    @Args('id') id: string,
  ): Promise<boolean> {
    const session = await this.sessions.byId(id);
    if (session === null || session.userId !== caller.sub) {
      return false;
    }
    await this.sessions.revoke(id);
    return true;
  }

  @Mutation(() => Boolean)
  changePassword(
    @CurrentUser() caller: TokenPayload,
    @Args('currentPassword') currentPassword: string,
    @Args('newPassword') newPassword: string,
  ): Promise<boolean> {
    return this.sessions.changePassword(
      caller.sub,
      currentPassword,
      newPassword,
    );
  }

  @Public()
  @Mutation(() => Boolean)
  requestPasswordReset(@Args('email') email: string): Promise<boolean> {
    return this.sessions.requestPasswordReset(email);
  }

  @Roles('ADMIN')
  @Mutation(() => String)
  resetPassword(
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<string> {
    return this.sessions.resetPassword(userId);
  }
}

function toSession(
  document: {
    _id: string;
    userId: string;
    createdAt: Date;
    expiresAt: Date;
  } | null,
): Session | null {
  return document === null
    ? null
    : {
        id: document._id,
        userId: document.userId,
        createdAt: document.createdAt,
        expiresAt: document.expiresAt,
      };
}

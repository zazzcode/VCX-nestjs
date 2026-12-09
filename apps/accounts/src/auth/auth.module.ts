import { Module } from '@nestjs/common';
import { AuthResolver } from './auth.resolver.js';
import { AuthController } from './auth.controller.js';
import { TokenKeys } from './token-keys.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [SessionsModule, UsersModule],
  providers: [AuthResolver, TokenKeys],
  controllers: [AuthController],
  exports: [TokenKeys],
})
export class AuthFeatureModule {}

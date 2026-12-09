import { Body, Controller, HttpCode, Injectable, Post } from '@nestjs/common';
import fetch from 'node-fetch';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { UsersService, toUser } from '../users/users.service.js';

export interface AvatarUrl {
  url: string;
}

@Injectable()
@Controller('internal/profile')
export class LegacyAvatarController {
  constructor(private readonly users: UsersService) {}

  @Post('avatar')
  @HttpCode(200)
  async avatar(
    @CurrentUser() caller: TokenPayload,
    @Body() dto: AvatarUrl,
  ): Promise<{ stored: boolean; status?: number; user?: unknown }> {
    const response = await fetch(dto.url);
    if (!response.ok) {
      return { stored: false, status: response.status };
    }
    await this.users.update(caller.sub, { avatarUrl: dto.url });
    const account = await this.users.documentById(caller.sub);
    return { stored: true, status: response.status, user: toUser(account!) };
  }
}

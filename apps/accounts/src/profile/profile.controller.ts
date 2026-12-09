import { Body, Controller, HttpCode, Post, Put } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, Matches } from 'class-validator';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { UsersService, toUser } from '../users/users.service.js';
import { AvatarClient, type AvatarRefusal } from './avatar.client.js';

function refusalOf(reason: AvatarRefusal): string {
  switch (reason) {
    case 'not-allowlisted':
      return 'The avatar URL is not on the allowlist';
    case 'redirect':
      return 'The avatar host answered with a redirect, which is not followed';
    case 'not-served':
      return 'The avatar host did not serve the avatar';
  }
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z0-9_ ]{1,80}$/, {
    message: 'A display name is 1 to 80 letters, digits, underscores or spaces',
  })
  displayName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

export class AvatarFetchDto {
  @IsString()
  url!: string;
}

@Controller('internal/profile')
export class ProfileController {
  constructor(
    private readonly users: UsersService,
    private readonly avatars: AvatarClient,
  ) {}

  @Put()
  async update(
    @CurrentUser() caller: TokenPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    const changes: Record<string, string> = {};
    if (dto.displayName !== undefined) {
      changes.displayName = dto.displayName;
    }
    if (dto.email !== undefined) {
      changes.email = dto.email;
    }
    await this.users.update(caller.sub, changes);
    const account = await this.users.documentById(caller.sub);
    return toUser(account!);
  }

  @Post('avatar/fetch')
  @HttpCode(200)
  async fetchAvatar(
    @CurrentUser() caller: TokenPayload,
    @Body() dto: AvatarFetchDto,
  ) {
    const result = await this.avatars.fetch(dto.url);
    if (!result.ok) {
      return {
        stored: false,
        reason: refusalOf(result.reason),
      };
    }
    await this.users.update(caller.sub, { avatarUrl: dto.url });
    const account = await this.users.documentById(caller.sub);
    return { stored: true, user: toUser(account!) };
  }
}

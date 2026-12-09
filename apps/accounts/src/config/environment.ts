import { IsInt, IsString, Max, Min, MinLength } from 'class-validator';
import { Integer } from '@vcx/config';

export class Environment {
  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  ACCOUNTS_PORT = 3101;

  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsString()
  @MinLength(32)
  INTERNAL_SERVICE_TOKEN!: string;

  @IsString()
  AVATAR_ALLOWED_ORIGINS = 'https://avatars.vcx.exchange';

  get avatarOrigins(): string[] {
    return this.AVATAR_ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '');
  }
}

import { IsInt, IsString, Max, Min, MinLength } from 'class-validator';
import { Integer } from '@vcx/config';

export class Environment {
  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  NOTIFICATIONS_PORT = 3103;

  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsString()
  @MinLength(32)
  INTERNAL_SERVICE_TOKEN!: string;

  @IsString()
  WEBHOOK_ALLOWED_ORIGINS = 'http://127.0.0.1:4010';

  get webhookOrigins(): string[] {
    return this.WEBHOOK_ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '');
  }
}

import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { Integer } from '@vcx/config';

export class Environment {
  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  GATEWAY_PORT = 3000;

  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  ACCOUNTS_PORT = 3101;

  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  TRADING_PORT = 3102;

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

  @IsOptional()
  @IsString()
  PARTNER_ORIGINS = 'http://127.0.0.1:3000,http://localhost:3000';

  @IsOptional()
  @IsString()
  REDIRECT_ORIGINS = 'http://127.0.0.1:3000,http://localhost:3000';

  static originsOf(value: string): readonly string[] {
    return value
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '');
  }
}

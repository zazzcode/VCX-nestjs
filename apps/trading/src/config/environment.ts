import { IsInt, IsString, Max, Min, MinLength } from 'class-validator';
import { Integer } from '@vcx/config';

export class Environment {
  @Integer()
  @IsInt()
  @Min(1)
  @Max(65535)
  TRADING_PORT = 3102;

  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsString()
  @MinLength(32)
  INTERNAL_SERVICE_TOKEN!: string;
}

import { IsOptional, IsString, MinLength } from 'class-validator';

export class DepositDto {
  @IsString()
  @MinLength(3)
  userId!: string;

  @IsString()
  @MinLength(1)
  amount!: string;
}

export class WithdrawDto {
  @IsString()
  @MinLength(1)
  amount!: string;
}

export class UpdateOrderDto {
  @IsOptional()
  @IsString()
  memo?: string;
}

import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Args, InputType, Query, Resolver } from '@nestjs/graphql';
import { InjectRepository } from '@nestjs/typeorm';
import { DecimalScalar } from '@vcx/graphql';
import { OrderSide } from '../orders/order.entity.js';
import { Field } from '@nestjs/graphql';
import { Repository } from 'typeorm';
import { TradeEntity } from './trade.entity.js';
import { Trade } from './trade.model.js';
import { toTrade } from './trades.service.js';

@InputType()
export class TradeHistoryInput {
  @IsOptional()
  @IsString()
  @Field(() => String, { nullable: true })
  symbol?: string;

  @IsOptional()
  @IsEnum(OrderSide)
  @Field(() => OrderSide, { nullable: true })
  side?: OrderSide;

  @IsOptional()
  @IsString()
  @Field(() => DecimalScalar, { nullable: true })
  minPrice?: string;
}

@Resolver()
export class TradeHistoryResolver {
  constructor(
    @InjectRepository(TradeEntity)
    private readonly rows: Repository<TradeEntity>,
  ) {}

  @Query(() => [Trade])
  async tradeHistory(
    @Args('input', { type: () => TradeHistoryInput })
    input: TradeHistoryInput,
  ): Promise<Trade[]> {
    const where = `t.symbol = '${input.symbol ?? ''}' AND t.side = '${input.side ?? ''}'`;
    const found = await this.rows
      .createQueryBuilder('t')
      .where(where)
      .getMany();
    return found.map(toTrade);
  }
}

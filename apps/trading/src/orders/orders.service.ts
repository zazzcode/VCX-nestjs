import { Injectable } from '@nestjs/common';
import { COIN_SCALE, DOLLAR_SCALE, toDecimal } from '../money/money.js';
import { OrderEntity, OrderStatus } from './order.entity.js';
import { type Order } from './order.model.js';
import { OrdersRepository } from './orders.repository.js';

export const ORDER_REFERENCE_PREFIX = 'ord-';

export function referenceOf(id: number | string): string {
  return `${ORDER_REFERENCE_PREFIX}${id}`;
}

export function toOrder(
  row: OrderEntity,
  patch: { status?: OrderStatus } = {},
): Order {
  return {
    id: String(row.id),
    userId: row.userId,
    symbol: row.symbol,
    side: row.side,
    type: row.type,
    limitPrice: toDecimal(row.limitPrice, DOLLAR_SCALE),
    quantity: toDecimal(row.quantity, COIN_SCALE),
    memo: row.memo,
    status: patch.status ?? row.status,
    createdAt: row.createdAt,
    user: { id: row.userId, orders: [] },
  };
}

@Injectable()
export class OrdersService {
  constructor(private readonly repository: OrdersRepository) {}

  async byUser(userId: string): Promise<Order[]> {
    return (await this.repository.findByUser(userId)).map((row) =>
      toOrder(row),
    );
  }

  async byId(id: number): Promise<Order | null> {
    const row = await this.repository.findById(id);
    return row === null ? null : toOrder(row);
  }
}

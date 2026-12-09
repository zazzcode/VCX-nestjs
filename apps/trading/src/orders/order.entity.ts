import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum OrderSide {
  BUY = 'BUY',
  SELL = 'SELL',
}

export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
}

export enum OrderStatus {
  OPEN = 'OPEN',
  FILLED = 'FILLED',
  CANCELLED = 'CANCELLED',
}

@Entity('orders')
@Index(['symbol', 'status'])
@Index(['userId', 'createdAt'])
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 26 })
  userId: string;

  @Index(['reference'], { unique: true })
  @Column({ type: 'varchar', length: 32, nullable: true })
  reference: string | null;

  @Column({ length: 16 })
  symbol: string;

  @Column({ type: 'enum', enum: OrderSide })
  side: OrderSide;

  @Column({ type: 'enum', enum: OrderType })
  type: OrderType;

  @Column({ type: 'bigint' })
  limitPrice: string;

  @Column({ type: 'bigint' })
  quantity: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  memo: string | null;

  @Column({ type: 'enum', enum: OrderStatus })
  status: OrderStatus;

  @Column({ type: 'datetime', precision: 3 })
  createdAt: Date;

  @Column({ type: 'datetime', precision: 3 })
  updatedAt: Date;
}
